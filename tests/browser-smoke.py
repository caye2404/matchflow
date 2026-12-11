"""Optional browser smoke test: pip install playwright; playwright install chromium."""
from pathlib import Path
import os, tempfile, zipfile
from playwright.sync_api import sync_playwright, expect
from openpyxl import load_workbook
ROOT=Path(__file__).resolve().parents[1]
# Minimal real XLSX fixture, created without dependencies.
with tempfile.TemporaryDirectory() as td:
    xlsx=Path(td)/'payments.xlsx'
    with zipfile.ZipFile(xlsx,'w',zipfile.ZIP_DEFLATED) as z:
        z.writestr('xl/workbook.xml','<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Payments" sheetId="1" r:id="rId1"/><sheet name="Other" sheetId="2" r:id="rId2"/><sheet name="Invalid" sheetId="3" r:id="rId3"/></sheets></workbook>')
        z.writestr('xl/_rels/workbook.xml.rels','<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet"/><Relationship Id="rId2" Target="worksheets/sheet2.xml" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet"/><Relationship Id="rId3" Target="worksheets/sheet3.xml" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet"/></Relationships>')
        z.writestr('xl/worksheets/sheet1.xml','<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Reference</t></is></c><c r="B1" t="inlineStr"><is><t>Paid</t></is></c></row><row r="12"><c r="A12" t="inlineStr"><is><t>INV-001</t></is></c><c r="B12"><v>120</v></c></row></sheetData></worksheet>')
        z.writestr('xl/worksheets/sheet2.xml','<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData><row><c r="A1" t="inlineStr"><is><t>Reference</t></is></c><c r="B1" t="inlineStr"><is><t>Paid</t></is></c></row><row><c r="A2" t="inlineStr"><is><t>INV-001</t></is></c><c r="B2"><v>80</v></c></row></sheetData></worksheet>')
        z.writestr('xl/worksheets/sheet3.xml','<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData/></worksheet>')
    with sync_playwright() as p:
        engine=os.getenv('MATCHFLOW_BROWSER','chromium')
        if engine not in ('chromium','firefox','webkit'):raise ValueError('Unsupported test browser')
        args={'headless':True}
        if engine=='chromium':
            args['args']=['--no-sandbox']
            if os.getenv('CHROMIUM_PATH'):args['executable_path']=os.environ['CHROMIUM_PATH']
        browser=getattr(p,engine).launch(**args)
        page=browser.new_page(viewport={'width':1280,'height':950},accept_downloads=True)
        errors=[]; network=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('request',lambda r: network.append(r.url) if r.url.startswith(('http:','https:')) else None)
        page.set_content((ROOT/'index.html').read_text(encoding='utf-8'))
        network.clear()
        assert page.locator('body').get_attribute('data-mode')=='easy'
        assert page.locator('#profilePanel').is_hidden()
        assert page.locator('#sessionPanel').is_hidden()
        assert page.locator('#keyA').is_hidden()
        page.locator('#mode').select_option('pro')
        page.locator('#demo').click();expect(page.locator('#output')).to_be_visible(timeout=15000)
        assert page.locator('#rows tr').count()==7
        assert page.locator('.metric.matched strong').inner_text()=='2'
        assert page.locator('.metric.duplicate strong').inner_text()=='1'
        page.locator('#filter').select_option('difference')
        assert page.locator('#rows tr').count()==1
        page.locator('#search').fill('no-match');assert page.locator('#rows tr').count()==0
        page.locator('#search').fill('');page.locator('#filter').select_option('all')
        with page.expect_download() as dl: page.locator('#download').click()
        assert dl.value.suggested_filename=='matchflow-results.csv'
        assert 'INV-005' in Path(dl.value.path()).read_text(encoding='utf-8-sig')
        page.locator('#language').select_option('es');assert page.locator('html').get_attribute('lang')=='es'
        page.locator('#fileA').set_input_files(str(ROOT/'examples/invoices.csv'))
        page.locator('#fileB').set_input_files(str(xlsx))
        expect(page.locator('#nameB')).to_contain_text('Payments', timeout=15000)
        expect(page.locator('#previewA')).to_be_visible(timeout=15000)
        expect(page.locator('#run')).to_be_enabled(timeout=15000)
        page.locator('#run').click();expect(page.locator('#output')).to_be_visible(timeout=15000);assert page.locator('.metric.matched strong').inner_text()=='1'
        assert '12' in page.locator('#rows tr').first.inner_text()
        assert page.locator('#sheetB option').count()==3
        assert '120' in page.locator('#previewTableB').inner_text()
        page.locator('#sheetB').select_option('1')
        expect(page.locator('#nameB')).to_contain_text('Other', timeout=15000)
        assert page.locator('#output').is_hidden()
        assert '80' in page.locator('#previewTableB').inner_text()
        page.locator('#run').click();expect(page.locator('#output')).to_be_visible(timeout=15000)
        assert page.locator('.metric.difference strong').inner_text()=='1'
        page.locator('#sheetB').select_option('2')
        expect(page.locator('#message')).to_contain_text('Empty file', timeout=15000)
        assert page.locator('#run').is_disabled()
        assert page.locator('#previewB').is_hidden()
        page.locator('#sheetB').select_option('0')
        expect(page.locator('#run')).to_be_enabled(timeout=15000)
        assert '120' in page.locator('#previewTableB').inner_text()
        assert '1 importes inválidos' in page.locator('#qualityA').inner_text()
        page.locator('#amountA').select_option('Invoice')
        assert 'misma columna' in page.locator('#qualityA').inner_text()
        assert page.locator('#run').is_disabled()
        page.locator('#amountA').select_option('Amount')
        # Verify both review-only modes and their exports in the real UI.
        page.locator('#fileA').set_input_files({'name':'review-a.csv','mimeType':'text/csv','buffer':b'Invoice,Amount\nGROUP-1,100\nFuzzy-001,42\nPARTIAL,50'})
        page.locator('#fileB').set_input_files({'name':'review-b.csv','mimeType':'text/csv','buffer':b'Reference,Paid\nGROUP-1,40\nGROUP-1,60\nFuzzy 001,42\nPARTIAL,20'})
        expect(page.locator('#run')).to_be_enabled(timeout=15000)
        page.locator('#smart').check()
        page.locator('#finance').check()
        page.locator('#run').click();expect(page.locator('#output')).to_be_visible(timeout=15000)
        assert page.locator('#smartRows tr').count()==1
        assert page.locator('#financeRows tr').count()==2
        assert page.locator('.metric.matched strong').inner_text()=='0'
        assert '30.00' in page.locator('#financeRows').inner_text()
        with page.expect_download() as review: page.locator('#financeDownload').click()
        assert 'review_only' in Path(review.value.path()).read_text(encoding='utf-8-sig')
        with page.expect_download() as smart: page.locator('#smartDownload').click()
        assert 'suggestion_only' in Path(smart.value.path()).read_text(encoding='utf-8-sig')
        decision=page.locator('#smartRows select').first
        note=page.locator('#smartRows input').first
        decision.select_option('accepted')
        note.fill('verified manually')
        assert '1 aceptadas' in page.locator('#smartSummary').inner_text()
        assert page.locator('.metric.matched strong').inner_text()=='0'
        with page.expect_download() as audited: page.locator('#smartDownload').click()
        audit=Path(audited.value.path()).read_text(encoding='utf-8-sig')
        assert 'accepted' in audit and 'verified manually' in audit and 'suggestion_only' in audit
        page.locator('#language').select_option('en')
        assert decision.input_value()=='accepted'
        assert note.input_value()=='verified manually'
        decision.select_option('rejected')
        assert '1 rejected' in page.locator('#smartSummary').inner_text()
        page.locator('#language').select_option('es')
        page.locator('#run').click();expect(page.locator('#output')).to_be_visible(timeout=15000)
        assert page.locator('#smartRows select').first.input_value()=='pending'
        assert page.locator('#smartRows input').first.input_value()==''
        # Save a reviewed session and restore it after replacing the working files.
        decision.select_option('accepted')
        note.fill('session note')
        with page.expect_download() as saved: page.locator('#saveSession').click()
        assert saved.value.suggested_filename=='matchflow-session.json'
        session_path=Path(td)/'matchflow-session.json'
        saved.value.save_as(str(session_path))
        page.locator('#demo').click();expect(page.locator('#output')).to_be_visible(timeout=15000)
        page.once('dialog',lambda d:d.accept())
        page.locator('#sessionFile').set_input_files(str(session_path))
        expect(page.locator('#sessionMessage')).to_contain_text('1 decisiones recuperadas',timeout=30000)
        assert page.locator('#smartRows select').first.input_value()=='accepted'
        assert page.locator('#smartRows input').first.input_value()=='session note'
        assert page.locator('.metric.matched strong').inner_text()=='0'
        page.locator('#sessionFile').set_input_files({'name':'invalid.json','mimeType':'application/json','buffer':b'{}'})
        expect(page.locator('#sessionMessage')).to_contain_text('Invalid session')
        assert page.locator('#output').is_visible()
        assert page.locator('#smartRows select').first.input_value()=='accepted'
        # Composite-key regression: same invoice number, distinct suppliers.
        page.locator('#fileA').set_input_files({'name':'multi-a.csv','mimeType':'text/csv','buffer':b'Invoice,Supplier,Amount\n001,A,10\n001,B,20'})
        page.locator('#fileB').set_input_files({'name':'multi-b.csv','mimeType':'text/csv','buffer':b'Reference,Vendor,Paid\n001,A,10\n001,B,20'})
        expect(page.locator('#run')).to_be_enabled(timeout=15000)
        page.locator('#key2A').select_option('Supplier')
        assert page.locator('#run').is_disabled()
        page.locator('#key2B').select_option('Vendor')
        assert page.locator('#smart').is_disabled()
        page.locator('#run').click();expect(page.locator('#output')).to_be_visible(timeout=15000)
        assert page.locator('.metric.matched strong').inner_text()=='2'
        page.locator('#key2A').select_option('Invoice')
        assert page.locator('#run').is_disabled()
        assert page.locator('#output').is_hidden()
        page.locator('#key2A').select_option('Supplier')
        page.locator('#run').click();expect(page.locator('#output')).to_be_visible(timeout=15000)
        assert page.locator('.metric.duplicate strong').inner_text()=='0'
        # Cancel synchronously before the worker can publish a result, then run again.
        page.evaluate("() => { document.getElementById('run').click(); document.getElementById('cancel').click(); }")
        expect(page.locator('#output')).to_be_hidden()
        expect(page.locator('#download')).to_be_disabled()
        expect(page.locator('#run')).to_be_enabled()
        # Cancel a delimited import before its worker can publish a result.
        page.evaluate("() => { const el=document.getElementById('fileA'); const d=new DataTransfer(); d.items.add(new File(['Invoice,Amount\\nSTALE,1'],'cancel.csv')); el.files=d.files; el.dispatchEvent(new Event('change')); document.getElementById('cancelImportA').click(); }")
        expect(page.locator('#run')).to_be_disabled()
        expect(page.locator('#previewA')).to_be_hidden()
        expect(page.locator('#cancelImportA')).to_be_hidden()
        expect(page.locator('#message')).to_contain_text('Importación cancelada')
        # A rapid replacement must never publish the earlier file.
        page.evaluate("() => { const el=document.getElementById('fileA'); for(const [name,value] of [['old.csv','OLD'],['new.csv','NEW']]){const d=new DataTransfer();d.items.add(new File(['Invoice,Amount\\n'+value+',1'],name));el.files=d.files;el.dispatchEvent(new Event('change'))} }")
        expect(page.locator('#previewTableA')).to_contain_text('NEW',timeout=15000)
        assert 'OLD' not in page.locator('#previewTableA').inner_text()
        # 10,000 distinct records per side, with an exact result count.
        content='Invoice,Amount\n'+'\n'.join(f'REF-{i:06d},1.25' for i in range(10000))
        for l in ['A','B']:
            page.locator('#file'+l).set_input_files({'name':'large-'+l+'.csv','mimeType':'text/csv','buffer':content.encode()})
        expect(page.locator('#run')).to_be_enabled(timeout=15000)
        page.locator('#run').click()
        expect(page.locator('#output')).to_be_visible(timeout=30000)
        assert page.locator('.metric.matched strong').inner_text().replace(',','').replace('.','')=='10000'
        assert page.locator('#rows tr').count()==300
        # Cancel export before the worker responds; results must remain.
        page.evaluate("() => { document.getElementById('excel').click(); document.getElementById('cancelExport').click(); }")
        expect(page.locator('#excel')).to_be_enabled()
        expect(page.locator('#output')).to_be_visible()
        expect(page.locator('#exportMessage')).to_contain_text('Exportación cancelada')
        assert page.locator('.metric.matched strong').inner_text().replace(',','').replace('.','')=='10000'
        # Changing settings cancels the export and invalidates stale results.
        page.evaluate("() => { document.getElementById('excel').click(); const el=document.getElementById('tolerance'); el.dispatchEvent(new Event('change')); }")
        expect(page.locator('#output')).to_be_hidden()
        expect(page.locator('#cancelExport')).to_be_hidden()
        page.locator('#run').click();expect(page.locator('#output')).to_be_visible(timeout=30000)
        # Inspect the actual downloaded workbook.
        with page.expect_download() as excel: page.locator('#excel').click()
        assert excel.value.suggested_filename=='matchflow-report.xlsx'
        with zipfile.ZipFile(excel.value.path()) as report:
            assert report.testzip() is None
            assert 'xl/worksheets/sheet5.xml' in report.namelist()
            assert b'Financial review' in report.read('xl/workbook.xml')
            assert b'<f>' not in report.read('xl/worksheets/sheet2.xml')
        report_path=Path(td)/'matchflow-report.xlsx'
        excel.value.save_as(str(report_path))
        book=load_workbook(report_path,read_only=True,data_only=False)
        assert book.sheetnames==['Summary','All results','Exceptions','Smart suggestions','Financial review']
        summary=dict(book['Summary'].values)
        assert summary['Version']=='1.3.0'
        assert summary['Records A']==10000
        assert summary['Valid total A (text)']=='12500.00'
        assert summary['matched']==10000
        assert book['All results']['A2'].value=='REF-000000'
        assert book['All results']['G2'].value=='0.00'
        book.close()
        assert page.locator('#totals .metric').count()==4
        assert page.locator('#statusBars .bar-row').count()==6
        page.locator('#language').select_option('pt')
        assert page.locator('html').get_attribute('lang')=='pt-BR'
        assert page.locator('#run').inner_text()=='Conciliar arquivos'
        assert 'valores inválidos' in page.locator('#qualityA').inner_text()
        assert page.locator('.metric.matched span').inner_text()=='Coincide'
        assert page.locator('#excel').inner_text()=='Baixar relatório Excel ↓'
        page.locator('#language').select_option('es')
        # Portable profile round-trip, including no source rows or notes.
        import json
        page.locator('#demo').click();expect(page.locator('#output')).to_be_visible(timeout=15000)
        page.locator('#profileName').fill('Proveedor mensual')
        page.locator('#tolerance').fill('0.25')
        page.locator('#finance').check()
        with page.expect_download() as profile: page.locator('#saveProfile').click()
        profile_path=Path(td)/'matchflow-profile.json'
        profile.value.save_as(str(profile_path))
        saved_profile=json.loads(profile_path.read_text(encoding='utf-8'))
        assert set(saved_profile)=={'format','version','name','options','smart','finance'}
        assert saved_profile['options']['tolerance']==25
        page.locator('#demo').click();expect(page.locator('#output')).to_be_visible(timeout=15000)
        page.once('dialog',lambda d:d.accept())
        page.locator('#profileFile').set_input_files(str(profile_path))
        expect(page.locator('#profileMessage')).to_contain_text('Perfil aplicado')
        assert page.locator('#tolerance').input_value()=='0.25'
        assert page.locator('#finance').is_checked()
        assert page.locator('#output').is_hidden()
        bad={**saved_profile,'options':{**saved_profile['options'],'keyA':'missing-column'}}
        page.locator('#profileFile').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':json.dumps(bad).encode()})
        expect(page.locator('#profileMessage')).to_contain_text('Faltan columnas')
        assert page.locator('#keyA').input_value()=='Invoice'
        assert page.locator('#tolerance').input_value()=='0.25'
        page.set_viewport_size({'width':390,'height':844});page.locator('#demo').click();expect(page.locator('#output')).to_be_visible(timeout=15000)
        page.locator('#mode').select_option('easy')
        expect(page.locator('#visualRing')).to_be_visible()
        assert page.locator('#visualMatched').inner_text()=='2'
        assert page.locator('#visualReview').inner_text()=='5'
        assert page.locator('#visualPercent').inner_text()=='29%'
        assert page.locator('#metrics').is_hidden()
        assert page.locator('#key2A').is_hidden()
        assert page.locator('#profilePanel').is_hidden()
        page.locator('#showReview').click()
        assert page.locator('#rows tr').count()==5
        page.locator('#showAll').click()
        assert page.locator('#rows tr').count()==7
        page.locator('#mode').select_option('pro')
        assert page.locator('#profilePanel').is_visible()
        assert page.locator('#rows tr').count()==7
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors,errors
        assert not network,network
        if os.getenv('SCREENSHOT'):page.screenshot(path=os.environ['SCREENSHOT'],full_page=True)
        browser.close()
print('Browser smoke: demo, filters, search, CSV download, Spanish, XLSX import, mobile width, no network requests — passed')
