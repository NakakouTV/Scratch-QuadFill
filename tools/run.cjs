const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const runtime=process.env.SCRATCH_RUNTIME;
const project=fs.readFileSync(path.join(root,'QuadFill-v19.sb3'));
const sha256=crypto.createHash('sha256').update(project).digest('hex');
async function main(){
    const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-webgl','--ignore-gpu-blocklist']});
    try {
        const page=await browser.newPage();
        await page.route('**/*',route=>route.request().url()==='http://quad.invalid/' ?
            route.fulfill({contentType:'text/html',body:'<canvas width="480" height="360"></canvas>'}):route.abort());
        await page.goto('http://quad.invalid/');
        for(const n of ['storage','render','vm']){
            const base=runtime?path.join(runtime,n):path.join(root,'node_modules','@scratch','scratch-'+n);
            await page.addScriptTag({path:path.join(base,'dist','web','scratch-'+n+'.js')});
        }
        await page.addScriptTag({path:path.join(__dirname,'standard.js')});
        const bench=process.argv.includes('--bench');
        const result=await page.evaluate(async({bytes,bench})=>{
            const vm=new VirtualMachine(),renderer=new ScratchRender(document.querySelector('canvas'));
            vm.attachRenderer(renderer);
            vm.attachStorage(new (ScratchStorage.default||ScratchStorage.ScratchStorage||ScratchStorage)());
            await vm.loadProject(new Uint8Array(bytes).buffer);
            const saved=await vm.saveProjectSb3();
            await vm.loadProject(await saved.arrayBuffer());
            await new Promise(r=>setTimeout(r,300));
            renderer.draw();
            return measure(vm,renderer,bench);
        },{bytes:[...project],bench});
        console.log(JSON.stringify({sha256,chrome:browser.version(),result},null,2));
        if(!bench&&(!result.stdPass||!result.degPass))process.exitCode=1;
    } finally {await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
