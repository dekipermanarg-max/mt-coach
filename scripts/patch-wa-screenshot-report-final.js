const fs=require("fs"),path=require("path");
const file=path.join(process.cwd(),"app/monitoring/page.tsx");
const logoFile=path.join(process.cwd(),"scripts/patch-wa-screenshot-exact-logo-v2.js");
let source=fs.readFileSync(file,"utf8");
const logo=(fs.readFileSync(logoFile,"utf8").match(/const logoData = "(data:image\/webp;base64,[^"]+)";/)||[])[1];
if(!logo)throw new Error("BAC logo asset missing");
const a=source.indexOf("  async function generateReportImage() {"),b=source.indexOf("  async function copyWaReport()",a);
if(a<0||b<0)throw new Error("Report generator not found");

const block=`  async function generateReportImage() {
    if(!reportRows.length){setReportImageError("Tidak ada sesi pada tanggal yang dipilih untuk dibuatkan screenshot.");return;}
    setGeneratingReportImage(true);setReportImageError(null);setMessage("");
    try{
      const W=1648,M=48,headY=195,statH=110,tableY=338,headH=74,rowH=72;
      const cols:Array<[string,number]>=[["MT",180],["Rombel",155],["Mapel",145],["Jenis Sesi",110],["Topik / Subtopik",125],["Attendance",100],["Starchamps",100],["Activity Score",95],["Report Sessions",95],["Foto KBM",75],["Report WA",75],["Foto Pengumpulan Gadget",135],["AuVi TV",75],["LD",87]];
      const TW=W-96,TH=headH+reportRows.length*rowH,legendY=tableY+TH+20,footerY=legendY+100,H=Math.max(924,footerY+94);
      const c=document.createElement("canvas");c.width=W*2;c.height=H*2;const x=c.getContext("2d");if(!x)throw new Error("Canvas tidak tersedia");x.scale(2,2);
      const box=(a:number,b:number,w:number,h:number,r:number,col:string)=>{x.fillStyle=col;x.beginPath();x.roundRect(a,b,w,h,r);x.fill();};
      const wrap=(v:string,max:number,n=2)=>{const out:string[]=[];let line="";String(v||"—").split(/\\s+/).forEach(w=>{const t=line?line+" "+w:w;if(x.measureText(t).width<=max)line=t;else{if(line)out.push(line);line=w;}});if(line)out.push(line);if(out.length>n){out.length=n;out[n-1]=out[n-1].slice(0,-1)+"…";}return out;};
      const mark=(cx:number,cy:number,s:"ok"|"no"|"na",r=21)=>{if(s==="na"){x.fillStyle="#94a3b8";x.font="800 27px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText("—",cx,cy);x.textAlign="left";x.textBaseline="alphabetic";return;}x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.fillStyle=s==="ok"?"#d9f8e5":"#ffdede";x.fill();x.fillStyle=s==="ok"?"#079b4b":"#d71920";x.font="900 29px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(s==="ok"?"✓":"×",cx,cy+1);x.textAlign="left";x.textBaseline="alphabetic";};
      const pill=(px:number,py:number,pw:number,ph:number,t:string,bg:string,fg:string)=>{box(px,py,pw,ph,ph/2,bg);x.fillStyle=fg;x.font="800 13px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(String(t||"—"),px+pw/2,py+ph/2+1,pw-10);x.textAlign="left";x.textBaseline="alphabetic";};
      x.fillStyle="#f7faff";x.fillRect(0,0,W,H);box(10,10,W-20,H-20,26,"#fff");x.strokeStyle="#dce7f2";x.lineWidth=1.5;x.beginPath();x.roundRect(10,10,W-20,H-20,26);x.stroke();
      const logoImg=new Image();const logoReady=new Promise<boolean>(resolve=>{logoImg.onload=()=>resolve(true);logoImg.onerror=()=>resolve(false);logoImg.src="BAC_LOGO";});const logoLoaded=await Promise.race([logoReady,new Promise<boolean>(resolve=>window.setTimeout(()=>resolve(false),2500))]);if(logoLoaded&&logoImg.naturalWidth>0)x.drawImage(logoImg,48,31,218,122);else{x.fillStyle="#0b8fae";x.font="900 28px Arial";x.fillText("BRAIN",52,76);x.fillText("ACADEMY",52,108);x.font="700 14px Arial";x.fillText("By Ruangguru",52,130);}
      x.fillStyle="#12345b";x.font="900 48px Arial";x.fillText("REPORT KELENGKAPAN",312,61);x.fillText("ADMINISTRASI MT",312,111);
      x.fillStyle="#61748d";x.font="700 23px Arial";x.fillText(formatDate(waDate),355,153);x.fillStyle="#1677a8";x.font="800 25px Arial";x.fillText("•",565,153);
      const branch=branchId==="all"?"Semua Cabang":nameOf(branches,branchId);box(600,127,Math.min(360,Math.max(220,x.measureText(branch).width+64)),38,20,"#edf4fc");x.fillStyle="#12345b";x.font="700 22px Arial";x.fillText("●",616,153);x.fillText(branch,644,153);
      x.beginPath();x.moveTo(1250,10);x.bezierCurveTo(1380,10,1460,155,1638,165);x.lineTo(1638,10);x.closePath();const roof=x.createLinearGradient(1270,10,1638,170);roof.addColorStop(0,"#0c4778");roof.addColorStop(1,"#0c315d");x.fillStyle=roof;x.fill();
      x.strokeStyle="#80a6c9";x.lineWidth=5;x.globalAlpha=.45;x.beginPath();x.moveTo(1430,124);x.quadraticCurveTo(1460,55,1490,124);x.moveTo(1470,124);x.quadraticCurveTo(1510,35,1550,124);x.moveTo(1528,124);x.quadraticCurveTo(1572,20,1618,124);x.stroke();x.globalAlpha=1;
      const stat=(px:number,pw:number,bg:string,kind:string,val:string,label:string)=>{box(px,headY,pw,statH,22,bg);const cx=px+58,cy=headY+55;if(kind==="stack"){x.fillStyle="#078bb4";for(let i=0;i<3;i++){x.beginPath();x.moveTo(cx-29,cy-20+i*15);x.lineTo(cx,cy-34+i*15);x.lineTo(cx+30,cy-20+i*15);x.lineTo(cx,cy-5+i*15);x.closePath();x.fill();}}else{x.beginPath();x.arc(cx,cy,29,0,Math.PI*2);x.fillStyle=kind==="ok"?"#08a64e":"#e21c24";x.fill();x.fillStyle="#fff";x.font="900 37px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(kind==="ok"?"✓":"×",cx,cy+1);}x.textAlign="left";x.textBaseline="alphabetic";x.fillStyle="#12345b";x.font="900 43px Arial";x.fillText(val,px+112,headY+54);x.font="700 21px Arial";x.fillText(label,px+112,headY+82);};
      stat(48,310,"#e9f9f1","ok",String(reportCompleteCount),"sesi lengkap");stat(376,310,"#fff0f0","no",String(reportIncompleteCount),"belum lengkap");stat(704,292,"#e7f4ff","stack",String(reportRows.length),"total sesi");
      box(1014,headY,586,statH,22,"#f3f6fb");const total=reportRows.reduce((s,r)=>s+adminTotal(r),0),done=reportRows.reduce((s,r)=>s+adminDone(r),0),pct=total?Math.round(done/total*100):0;x.fillStyle="#12345b";x.font="700 22px Arial";x.fillText("Kelengkapan administrasi",1042,headY+31);x.font="900 52px Arial";x.fillText(pct+"%",1042,headY+86);box(1174,headY+60,400,18,9,"#d6e0ed");if(pct)box(1174,headY+60,400*pct/100,18,9,"#08a957");
      box(M,tableY,TW,TH,18,"#fff");x.save();x.beginPath();x.roundRect(M,tableY,TW,TH,18);x.clip();const grad=x.createLinearGradient(0,tableY,0,tableY+headH);grad.addColorStop(0,"#124b73");grad.addColorStop(1,"#0d3558");x.fillStyle=grad;x.fillRect(M,tableY,TW,headH);
      const xs:number[]=[M];cols.forEach(q=>xs.push(xs[xs.length-1]+q[1]));x.strokeStyle="#376584";for(let i=1;i<xs.length-1;i++){x.beginPath();x.moveTo(xs[i],tableY);x.lineTo(xs[i],tableY+headH);x.stroke();}
      cols.forEach((q,i)=>{x.fillStyle="#fff";x.font="800 16px Arial";x.textAlign="center";x.textBaseline="middle";const lines=wrap(q[0],q[1]-12,3),lh=19,by=tableY+headH/2-(lines.length-1)*lh/2;lines.forEach((v,j)=>x.fillText(v,xs[i]+q[1]/2,by+j*lh,q[1]-10));});x.textAlign="left";x.textBaseline="alphabetic";
      reportRows.forEach((row,i)=>{const y=tableY+headH+i*rowH,simple=isSimpleSession(row),complete=adminDone(row)===adminTotal(row);x.fillStyle=i%2?"#f2f6fb":"#fff";x.fillRect(M,y,TW,rowH);x.fillStyle=complete?"#0aa65a":"#e11d2e";x.fillRect(M+9,y+10,6,rowH-20);x.strokeStyle="#e8eef5";x.beginPath();x.moveTo(M,y+rowH);x.lineTo(M+TW,y+rowH);x.stroke();
        const mt=nameOf(mts,row.mt_id),rombel=nameOf(rombels,row.rombel_id),mapel=nameOf(mapels,row.mapel_id),type=row.jenis_sesi||"KBM";x.fillStyle="#122e57";x.font="800 18px Arial";const ml=wrap(mt,cols[0][1]-30,2);ml.forEach((v,j)=>x.fillText(v,xs[0]+28,y+(ml.length===1?42:30)+j*20));
        pill(xs[1]+10,y+20,cols[1][1]-20,32,String(rombel),"#dff1ff","#08749b");x.fillStyle="#122e57";x.font="600 17px Arial";const mp=wrap(mapel,cols[2][1]-18,2);mp.forEach((v,j)=>x.fillText(v,xs[2]+10,y+(mp.length===1?43:32)+j*18));
        const sb=type==="Klinik PR"?"#dbeafe":type==="Trial Class"?"#fff1c7":"#ffe1e1",sc=type==="Klinik PR"?"#1d4ed8":type==="Trial Class"?"#b45309":"#c61e27";pill(xs[3]+8,y+20,cols[3][1]-16,32,type,sb,sc);
        x.fillStyle="#122e57";x.font="600 16px Arial";const tp=wrap(row.topik_sub_topik||"—",cols[4][1]-16,2);tp.forEach((v,j)=>x.fillText(v,xs[4]+9,y+(tp.length===1?43:32)+j*18));
        const st:Array<"na"|"ok"|"no">=simple?["na",row.attendance?"ok":"no","na","na","na","na","na","na","na","na"]:[row.topik_sub_topik_done?"ok":"no",row.attendance?"ok":"no",row.starchamps?"ok":"no",row.activity_score?"ok":"no",row.report_sessions?"ok":"no",row.foto_kbm?"ok":"no",row.report_wa?"ok":"no",["Ada","Online"].includes(String(row.gadget_collection_status||""))?"ok":"no",!row.auvi_tv?"na":row.auvi_tv_status==="Connect ke TV"?"ok":"no",!row.ld?"na":row.ld_status==="Sudah report ke CMS"?"ok":"no"];st.forEach((v,j)=>mark(xs[5+j]+cols[5+j][1]/2,y+rowH/2,v,21));
      });x.restore();
      box(M+8,legendY,TW-16,82,18,"#f2f6fb");mark(M+65,legendY+41,"ok",24);x.fillStyle="#122e57";x.font="800 22px Arial";x.fillText("Lengkap",M+110,legendY+35);x.fillStyle="#38516f";x.font="16px Arial";x.fillText("Semua dokumen/sesi terpenuhi",M+110,legendY+58);
      x.strokeStyle="#9aacc2";x.beginPath();x.moveTo(M+515,legendY+18);x.lineTo(M+515,legendY+64);x.stroke();mark(M+580,legendY+41,"no",24);x.fillStyle="#122e57";x.font="800 22px Arial";x.fillText("Belum lengkap",M+625,legendY+35);x.fillStyle="#38516f";x.font="16px Arial";x.fillText("Masih ada administrasi yang belum terpenuhi",M+625,legendY+58);
      x.beginPath();x.moveTo(M+1035,legendY+18);x.lineTo(M+1035,legendY+64);x.stroke();mark(M+1100,legendY+41,"na",24);x.fillStyle="#122e57";x.font="800 22px Arial";x.fillText("Tidak berlaku",M+1145,legendY+35);x.fillStyle="#38516f";x.font="16px Arial";x.fillText("Tidak wajib untuk sesi Klinik PR",M+1145,legendY+58);
      const fy=footerY+26;x.strokeStyle="#16b8b5";x.lineWidth=2;x.beginPath();x.moveTo(250,fy+12);x.lineTo(566,fy+12);x.moveTo(1082,fy+12);x.lineTo(1398,fy+12);x.stroke();x.fillStyle="#087fa5";x.font="900 21px Arial";x.textAlign="center";x.fillText("BRAIN ACADEMY CENTER  •  BY RUANGGURU",W/2,fy+12);x.fillStyle="#526a87";x.font="17px Arial";x.fillText("Dashboard Administrasi MT Regional Sumbar",W/2,fy+37);x.textAlign="left";
      x.beginPath();x.moveTo(10,H-88);x.bezierCurveTo(260,H-10,450,H-70,680,H-40);x.bezierCurveTo(1040,H-3,1320,H-78,W-10,H-24);x.lineTo(W-10,H-10);x.lineTo(10,H-10);x.closePath();x.fillStyle="#0b416f";x.fill();x.beginPath();x.moveTo(10,H-91);x.bezierCurveTo(260,H-24,460,H-83,690,H-51);x.bezierCurveTo(1040,H-14,1330,H-91,W-10,H-35);x.lineTo(W-10,H-24);x.bezierCurveTo(1320,H-67,1040,H+7,680,H-29);x.bezierCurveTo(450,H-59,260,H+6,10,H-77);x.closePath();x.fillStyle="#14b8b5";x.fill();
      setReportImage(c.toDataURL("image/png"));setShowWaReport(false);
    }catch(e){setReportImageError("Gagal membuat screenshot: "+(e instanceof Error?e.message:"Unknown error"));}
    finally{setGeneratingReportImage(false);}
  }

`;
const finalBlock=block.replace("BAC_LOGO",logo);
source=source.slice(0,a)+finalBlock+source.slice(b);fs.writeFileSync(file,source);
console.log("Applied supplied BAC report reference layout.");
