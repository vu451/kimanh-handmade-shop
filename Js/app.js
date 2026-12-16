/* ===== CẤU HÌNH: sửa tại config.js (API_URL, ZALO, FEATURES) ===== */
var CFG=window.KA_CONFIG||{},FEAT=CFG.FEATURES||{};
var CONFIG={zalo:CFG.ZALO||"0376093468",products:[]};
var API=CFG.API_URL||"";
var $=function(s){return document.querySelector(s)},$$=function(s){return[].slice.call(document.querySelectorAll(s))};
function feat(n){return FEAT[n]!==false}
function jget(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
function jset(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
var cart=jget("ka_cart",[]),orders=jget("ka_orders",[]).filter(function(o){return o&&o.code}),info=jget("ka_info",{}),
 tab="cart",RID=null,fresh="",LAST=null,cur="Tất cả",loadErr="",productsFresh=false,qs="",srt="",GRP={},SEL={},PC=null,PTIMER=null,lastN=-1,lastFocus=null;
function saveCart(){jset("ka_cart",cart);RID=null}
function saveOrders(){jset("ka_orders",orders)}
function money(n){return n>0?n.toLocaleString("vi-VN")+" ₫":"Liên hệ báo giá"}
function money0(n){return n>0?n.toLocaleString("vi-VN")+" ₫":"—"}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function fmt(ms){return ms?new Date(ms).toLocaleString("vi-VN",{dateStyle:"short",timeStyle:"short"}):""}
function normPhone(p){p=String(p||"").trim().replace(/[\s.\-()]/g,"");return p.replace(/^\+84/,"0").replace(/^84/,"0")}
/* Số di động Việt Nam: 10 chữ số, chấp nhận đầu số 03/05/07/08/09 */
function validVNPhone(p){return /^(03|05|07|08|09)\d{8}$/.test(normPhone(p))}
function netmsg(e){return(!e||e.name==="AbortError"||/fetch|network|load failed/i.test(e.message||""))?"Lỗi mạng, hãy thử lại.":e.message}
function copy(t){var ok=function(){toast("Đã sao chép")};if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,function(){toast(t)});else toast(t)}
function toast(t){var e=$("#toast");e.textContent=t;e.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(function(){e.classList.remove("on")},2400)}

/* ---- gọi máy chủ Apps Script ---- */
function api(fn){var a=[].slice.call(arguments,1);
 if(!API||/DAN_|DÁN/.test(API))return Promise.reject(new Error("Chưa cấu hình API_URL trong config.js"));
 var ac=window.AbortController?new AbortController():null,t=setTimeout(function(){ac&&ac.abort()},30000);
 return fetch(API,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({fn:fn,args:a}),signal:ac?ac.signal:undefined})
  .then(function(r){return r.json()})
  .then(function(j){clearTimeout(t);if(j&&j.__err)throw new Error(j.__err);return j},function(e){clearTimeout(t);throw e})}
/* tra cứu cả KA- lẫn KC-; backend cũ chưa có trackAny thì lùi về trackOrder */
function trackFull(code,phone){
 return api("trackAny",code,phone).catch(function(e){
  if(/Hàm không hợp lệ/i.test(e.message)&&/^KA-/.test(code))return api("trackOrder",code,phone).then(function(r){if(r&&r.ok){r.kind="order";r.code=code}return r});
  throw e})}

/* ---- ảnh & sản phẩm ---- */
function bag(c,w){return '<svg viewBox="0 0 400 420" style="'+(w||"")+'" role="img" aria-label="Minh họa túi"><use href="#bag" style="--c:'+esc(c)+'"/></svg>'}
function imgSrc(p){var i=String(p.img||"");if(!i)return"images/"+p.id+".jpg";if(/^https:\/\//i.test(i))return i;if(/^[\w\-]+\.(jpe?g|png|webp)$/i.test(i))return"images/"+i;return"https://drive.google.com/thumbnail?id="+i+"&sz=w700"}
function pic(p){return '<img decoding="async" class="ph" loading="lazy" src="'+esc(imgSrc(p))+'" alt="'+esc(p.name)+'" data-c="'+esc(p.c)+'">'}
function find(id){return CONFIG.products.filter(function(p){return p.id===id})[0]}
$$("img[data-fb],img.bagart").forEach(function(i){if(i.complete&&!i.naturalWidth)imgFail(i)});

function gkey(p){var g=GRP[p.id];return g?"g:"+String(g).trim().toLowerCase():"p:"+p.id}
function vars(p){var k=gkey(p);return CONFIG.products.filter(function(x){return gkey(x)===k})}
function grp(L){var seen={},out=[];L.forEach(function(p){var k=gkey(p);if(seen[k])return;seen[k]=1;
 var vs=vars(p),pick=vs.filter(function(v){return v.id===SEL[k]})[0]||L.filter(function(v){return gkey(v)===k&&v.stock>0})[0]||p;out.push(pick)});return out}
function sws(p,attr){var vs=vars(p);if(vs.length<2)return"";
 return '<div class="vrow" role="group" aria-label="Chọn màu">'+vs.map(function(v){return '<button type="button" class="swb" '+attr+'="'+esc(v.id)+'" aria-pressed="'+(v.id===p.id)+'" aria-label="'+esc(v.color)+(v.stock<=0?' (hết hàng)':'')+'" title="'+esc(v.color)+'" style="background:'+esc(v.c)+(v.stock<=0?';opacity:.4':'')+'"></button>'}).join("")+'</div>'}
function stk(p){var out=p.stock<=0&&!p.preorder,low=!out&&p.stock<=3;return '<span class="stk'+(out?' out':low?' low':'')+'">'+(out?'Hết hàng':p.stock<=0&&p.preorder?'Nhận đặt trước · '+(p.leadDays||'sẽ xác nhận')+' ngày':low?'Chỉ còn '+p.stock:'Còn hàng')+'</span>'}
function cardHtml(p,i){var id=esc(p.id),out=p.stock<=0&&!p.preorder,w=sws(p,"data-var"),needsChoice=(p.materials&&p.materials.length)||(p.colors&&p.colors.length)||(p.customOptions&&p.customOptions.length);
 return '<article class="card rv" style="--d:'+Math.min(i,8)*55+'ms"><div class="pic">'+pic(p)+'</div><div class="in">'+
 (w?'<span class="tag">'+esc(p.color)+'</span>'+w:'<span class="tag"><i class="sw" style="background:'+esc(p.c)+'"></i>'+esc(p.color)+'</span>')+
 '<h3>'+esc(p.name)+'</h3><span class="price">'+money(p.price)+'</span>'+stk(p)+
 (out?'':'<div class="qty" role="group" aria-label="Số lượng"><button type="button" data-cq="-1" data-qid="'+id+'" aria-label="Giảm">−</button><span id="q_'+id+'" aria-live="polite">1</span><button type="button" data-cq="1" data-qid="'+id+'" aria-label="Tăng">+</button></div><div class="cbtns">'+(needsChoice?'<button type="button" class="btn red" data-view="'+id+'">Chọn sợi / tùy chọn</button>':'<button type="button" class="btn" data-addq="'+id+'">Thêm vào giỏ</button><button type="button" class="btn red" data-buy="'+id+'">Đặt mua</button>')+'</div>')+
 '<button type="button" class="lnk" data-view="'+id+'">Xem chi tiết</button><button type="button" class="lnk" data-qv="'+id+'">Xem nhanh</button></div></article>'}
function skeleton(){var h="";for(var i=0;i<8;i++)h+='<div class="card sk" aria-hidden="true"><div class="pic"></div><div class="in"><i></i><i></i><i></i></div></div>';return h}
function renderFilters(){
 var cats=["Tất cả"].concat(CONFIG.products.map(function(p){return p.cat}).filter(function(v,i,a){return a.indexOf(v)===i}));
 if(cats.indexOf(cur)<0)cur="Tất cả";
 $("#filters").innerHTML=cats.map(function(c){return '<button type="button" class="chip" aria-pressed="'+(c===cur)+'" data-cat="'+esc(c)+'">'+esc(c)+'<small>'+(c==="Tất cả"?CONFIG.products.length:CONFIG.products.filter(function(p){return p.cat===c}).length)+'</small></button>'}).join("")}
var IO=null;
function reveal(root,anim){var els=[].slice.call((root||document).querySelectorAll(".rv:not(.in)"));
 if(anim===false||!("IntersectionObserver" in window)){els.forEach(function(e){e.classList.add("in")});return}
 if(!IO)IO=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting){x.target.classList.add("in");IO.unobserve(x.target)}})},{rootMargin:"0px 0px -6% 0px",threshold:.08});
 els.forEach(function(e){IO.observe(e)})}
function renderGrid(anim){var g=$("#grid");
 if(!CONFIG.products.length){g.innerHTML=loadErr?'<div class="note" style="grid-column:1/-1">Không tải được sản phẩm. '+esc(loadErr)+' <button type="button" class="mini" id="retry">Thử lại</button></div>':skeleton();return}
 var t=String(qs||"").trim().toLowerCase(),L=CONFIG.products.filter(function(p){return(cur==="Tất cả"||p.cat===cur)&&(!t||[p.name,p.id,p.cat,p.color].join(" ").toLowerCase().indexOf(t)>=0)});
 if(srt==="a")L.sort(function(x,y){return x.price-y.price});if(srt==="d")L.sort(function(x,y){return y.price-x.price});
 g.innerHTML=(!productsFresh&&loadErr?'<div class="note" style="grid-column:1/-1">Chưa đồng bộ được giá mới nhất: '+esc(loadErr)+'. Giá đang hiển thị có thể là dữ liệu lưu trên thiết bị.</div>':'')+(L.length?grp(L).map(cardHtml).join(""):'<p class="note" style="grid-column:1/-1">Không có sản phẩm phù hợp.</p>');
 reveal(g,anim)}
function qv(id){var e=$("#q_"+id);return Math.max(1,parseInt(e&&e.textContent,10)||1)}
function qchg(id,d){var p=find(id),e=$("#q_"+id);if(!p||!e)return;var m=Math.min(20,p.stock>0?p.stock:(p.preorder?20:1)),n=qv(id)+d;if(n>m){toast("Đã đạt số lượng tối đa");n=m}e.textContent=Math.max(1,n)}
function paint(){renderFilters();renderGrid();renderCart();renderOrders()}
function loadProducts(){
 productsFresh=false;
 var c=jget("ka_prod",null);
 if(c&&c.length&&!CONFIG.products.length){CONFIG.products=c;paint()}else if(!CONFIG.products.length)renderGrid();
 api("getProducts").then(function(p){
  if(!Array.isArray(p))throw new Error("Dữ liệu sản phẩm từ máy chủ không hợp lệ.");
  CONFIG.products=p;loadErr="";productsFresh=true;jset("ka_prod",p);
  cart.forEach(function(i){var product=find(i.id);if(!product)return;var r=resolveSelections(product,i.selections||[]);if(r.valid)i.selections=r.selections});
  saveCart();paint()
 }).catch(function(e){loadErr=netmsg(e);productsFresh=false;paint()})}

/* ---- ngăn kéo / menu ---- */
function openP(id){var p=$(id);lastFocus=document.activeElement;p.classList.add("on");p.setAttribute("aria-hidden","false");$("#scrim").classList.add("on");document.body.classList.add("lock");
 $("#menuBtn").setAttribute("aria-expanded",id==="#menu");var x=p.querySelector(".x");x&&x.focus({preventScroll:true})}
function closeP(){$$(".panel").forEach(function(p){p.classList.remove("on");p.setAttribute("aria-hidden","true")});$("#scrim").classList.remove("on");
 if(qvm.hidden)document.body.classList.remove("lock");$("#menuBtn").setAttribute("aria-expanded","false");
 if(lastFocus&&lastFocus.focus&&document.contains(lastFocus)){try{lastFocus.focus({preventScroll:true})}catch(e){}}lastFocus=null}
function toggleMenu(){if($("#menu").classList.contains("on"))closeP();else{closeP();openP("#menu")}}
function setTab(t){tab=t;if(t==="cart")fresh="";
 $$("#cart [role=tab]").forEach(function(b){b.setAttribute("aria-selected",b.dataset.tab===t)});
 $("#paneCart").classList.toggle("hidden",t!=="cart");$("#paneOrders").classList.toggle("hidden",t!=="orders");
 if(t==="orders"){renderOrders();syncOrders(true)}$("#cart .pbody").scrollTop=0}
function openCart(t){closeP();renderCart();renderOrders();setTab(t||tab);openP("#cart")}
function optionSelect(type,label,list) {
 if(!list||!list.length)return '';
 return '<label>'+esc(label)+'</label><select data-opt="'+esc(type)+'"><option value="">Chọn '+esc(label.toLowerCase())+'</option>'+
 list.map(function(x){var o=typeof x==='string'?{name:x,price:0}:x;return '<option value="'+esc(o.name)+'" data-price="'+(Number(o.price)||0)+'">'+esc(o.name)+(Number(o.price)>0?' (+'+money(o.price)+')':'')+'</option>'}).join('')+'</select>';
}
function selectedOption(p, selection) {
 var type=String(selection.type||''), list=[];
 if(type==='Chất liệu sợi') list=p.materials||[];
 else if(type==='Màu sợi') list=p.colors||[];
 else {
  var group=(p.customOptions||[]).filter(function(g){return String(g.name)===type})[0];
  if(!group)return null;
  list=group.choices||[];
 }
 var found=list.filter(function(x){return String(typeof x==='string'?x:x.name)===String(selection.name)})[0];
 if(!found)return null;
 var obj=typeof found==='string'?{name:found,price:0}:found, price=obj.price==null||obj.price===''?0:Number(obj.price);
 if(!isFinite(price)||price<0)return null;
 return {type:type,name:String(obj.name),price:Math.round(price)};
}
function resolveSelections(p, selections) {
 var out=[],extra=0,valid=true,types={};
 (selections||[]).forEach(function(x){var found=selectedOption(p,x);if(!found){valid=false;return}out.push(found);types[found.type]=true;extra+=found.price});
 if((p.materials||[]).length&&!types['Chất liệu sợi'])valid=false;
 if((p.colors||[]).length&&!types['Màu sợi'])valid=false;
 (p.customOptions||[]).forEach(function(g){if(!types[String(g.name)])valid=false});
 return {valid:valid&&out.length===(selections||[]).length,selections:out,extra:extra};
}
function view(id){var p=find(id);if(!p)return;
 var opts=optionSelect('material','Chất liệu sợi',p.materials)+optionSelect('selectedColor','Màu sợi',p.colors);
 (p.customOptions||[]).forEach(function(o){opts+=optionSelect('custom:'+o.name,o.name,o.choices||[])});
 $("#detailBody").innerHTML='<h2>'+esc(p.name)+'</h2><div style="background:var(--bg);border-radius:14px;padding:16px;margin:12px 0">'+pic(p)+'</div><p><b>Màu mẫu:</b> '+esc(p.color)+'<br><b>Giá cơ bản:</b> '+money(p.price)+'</p><p>'+esc(p.note)+'</p>'+
 (opts?'<div class="note"><b>Tùy biến sản phẩm</b><p class="hint">Phụ thu từng lựa chọn sẽ được máy chủ tính lại khi đặt hàng.</p>'+opts+'</div>':'')+
 (p.preorder?'<p class="sample">Có nhận đặt trước · Thời gian dự kiến '+(p.leadDays||'sẽ xác nhận')+' ngày</p>':'')+
 '<p class="sample">Sản phẩm thủ công có thể có sai khác nhỏ. Vui lòng kiểm tra tùy chọn trước khi đặt.</p>'+
 (p.stock>0||p.preorder?'<button type="button" class="btn red" data-addcustom="'+esc(p.id)+'">Thêm lựa chọn vào giỏ</button>':'<p class="sample">Hết hàng.</p>');
 closeP();openP("#detail")}


/* ---- GIỎ HÀNG ---- */
function updateCounts(){
 var n=cart.reduce(function(a,i){return a+i.q},0);
 $$("[data-cc]").forEach(function(e){e.textContent=n;e.classList.toggle("hidden",!n);if(lastN>=0&&n>lastN){e.classList.remove("bump");void e.offsetWidth;e.classList.add("bump")}});lastN=n;
 $$("[data-oc]").forEach(function(e){e.textContent=orders.length;e.classList.toggle("hidden",!orders.length)});
 $("#tabCart").textContent="Giỏ hàng"+(n?" ("+n+")":"");$("#tabOrders").textContent="Đơn đã đặt"+(orders.length?" ("+orders.length+")":"")}
function add(id,q){q=q||1;var p=find(id),l=cart.filter(function(i){return i.id===id})[0],max=Math.min(20,p&&p.stock>0?p.stock:(p&&p.preorder?20:1));
 if(l){if(l.q>=max){toast("Đã đạt số lượng tối đa");return false}l.q=Math.min(max,l.q+q)}else cart.push({id:id,q:Math.min(max,q)});
 saveCart();renderCart();toast("Đã thêm vào giỏ");return true}
function chg(id,d){var l=cart.filter(function(i){return i.id===id})[0],p=find(id);if(!l)return;
 if(d>0&&l.q>=Math.min(20,p&&p.stock>0?p.stock:(p&&p.preorder?20:1))){toast("Đã đạt số lượng tối đa");return}
 l.q+=d;if(l.q<1)cart=cart.filter(function(i){return i.id!==id});saveCart();renderCart()}
function rm(id){cart=cart.filter(function(i){return i.id!==id});saveCart();renderCart()}
function draft(){if($("#n"))info={name:$("#n").value,phone:$("#ph").value,address:$("#ad").value,note:$("#nt").value}}
function renderCart(){
 draft();updateCounts();var box=$("#paneCart");
 if(!cart.length){box.innerHTML='<div class="empty"><p><b>Giỏ hàng đang trống.</b></p><p class="hint">Chọn một chiếc túi ở mục Cửa hàng.</p><p><a class="btn red" href="#cua-hang" data-close>Xem túi</a></p>'+(orders.length?'<p><button type="button" class="btn" data-tab="orders">Xem đơn đã đặt ('+orders.length+')</button></p>':'')+'</div>';return}
 if(!CONFIG.products.length){box.innerHTML='<p class="note">'+(loadErr?'Chưa tải được sản phẩm: '+esc(loadErr)+' <button type="button" class="mini" id="retry">Thử lại</button>':'Đang tải giỏ hàng…')+'</p>';return}
 var sum=0,priced=productsFresh,cartChanged=false,rows=cart.map(function(i){var p=find(i.id);
  if(!p)return '<div class="crow"><div></div><div><b>Sản phẩm không còn bán</b><div class="cctl"><button type="button" class="lnk" data-rm="'+esc(i.id)+'">Xóa khỏi giỏ</button></div></div></div>';
  var resolved=resolveSelections(p,i.selections||[]),extra=resolved.extra,unit=Number(p.price||0)+extra,lt=unit*i.q;
  if(!resolved.valid){priced=false}else{
   if(JSON.stringify(i.selections||[])!==JSON.stringify(resolved.selections)){i.selections=resolved.selections;cartChanged=true}
  }
  sum+=lt;if(!(Number(p.price)>0))priced=false;
  var selectedText=resolved.valid&&resolved.selections.length?'<div class="hint">Đã chọn: '+resolved.selections.map(function(x){return esc(x.type)+': '+esc(x.name)+(x.price?' (+'+money(x.price)+')':'')}).join(' · ')+'</div>':'';
  var invalidText=!resolved.valid?'<div class="err">Lựa chọn sợi/tùy chọn đã thay đổi hoặc không còn hợp lệ. <button type="button" class="lnk" data-view="'+esc(i.id)+'">Chọn lại</button></div>':'';
  return '<div class="crow">'+pic(p)+'<div><b>'+esc(p.name)+'</b><div class="hint">'+esc(p.color)+' · Giá gốc: '+money(p.price)+'</div>'+selectedText+invalidText+'<div class="cctl"><div class="qty"><button type="button" data-dec="'+esc(i.id)+'" aria-label="Giảm">−</button><span>'+i.q+'</span><button type="button" data-inc="'+esc(i.id)+'" aria-label="Tăng">+</button></div><span class="lt">'+(resolved.valid&&p.price?money(lt):'Kiểm tra lựa chọn')+'</span><button type="button" class="lnk" data-rm="'+esc(i.id)+'">Xóa</button></div></div></div>'
 }).join("");
 if(cartChanged)saveCart();
 var n=cart.reduce(function(a,i){return a+i.q},0);
 box.innerHTML='<section class="blk"><h3><span class="n">1</span>Sản phẩm trong giỏ ('+n+')</h3>'+(productsFresh?'':'<div class="note">'+esc(loadErr||'Đang đồng bộ giá từ máy chủ...')+' Giá hiển thị từ bộ nhớ thiết bị chưa được xác nhận.</div>')+rows+'</section>'+
 '<form id="f" novalidate><section class="blk"><h3><span class="n">2</span>Thông tin nhận hàng</h3>'+
 '<label for="n">Họ tên</label><input id="n" autocomplete="name" value="'+esc(info.name)+'"><div class="err" id="en"></div>'+
 '<label for="ph">Số điện thoại</label><input id="ph" inputmode="tel" autocomplete="tel" value="'+esc(info.phone)+'"><div class="err" id="ep"></div>'+
 '<label for="ad">Địa chỉ nhận hàng</label><textarea id="ad" rows="2" autocomplete="street-address">'+esc(info.address)+'</textarea><div class="err" id="ea"></div>'+
 '<label for="nt">Ghi chú</label><input id="nt" value="'+esc(info.note)+'"></section>'+
 '<section class="blk"><h3><span class="n">3</span>Xác nhận đặt hàng</h3><dl class="sum"><div><dt>Số lượng</dt><dd>'+n+' sản phẩm</dd></div><div><dt>Phí ship</dt><dd>Trao đổi qua Zalo</dd></div><div class="tt"><dt>Tạm tính</dt><dd>'+(priced?money(sum):'Cần kiểm tra lựa chọn')+'</dd></div></dl>'+
 '<div class="note">Không cần tạo tài khoản. Sau khi tạo đơn, bạn có thể đặt cọc ở mục “Đơn đã đặt”. Sản phẩm không đổi trả.</div><button class="btn red" style="width:100%" type="submit">Tạo đơn hàng</button></section></form>';
}
function submit(e){e.preventDefault();
 var n=$("#n").value.trim(),ph=normPhone($("#ph").value),ad=$("#ad").value.trim(),ok=true;
 $("#en").textContent=n.length<2?(ok=false,"Nhập họ tên."):"";
 $("#ep").textContent=!validVNPhone(ph)?(ok=false,"Nhập số di động 10 số, đầu 03, 05, 07, 08 hoặc 09."):"";
 $("#ea").textContent=ad.length<8?(ok=false,"Nhập địa chỉ đầy đủ."):"";
 if(!ok)return;
 if(!productsFresh){toast("Chưa đồng bộ được giá mới nhất từ máy chủ. Hãy tải lại trang rồi thử lại.");return}
 var checkedLines=cart.map(function(i){var p=find(i.id);if(!p)return null;var r=resolveSelections(p,i.selections||[]);return r.valid?{item:i,product:p,resolved:r}:null});
 if(checkedLines.some(function(x){return !x})){toast("Có lựa chọn sợi không còn hợp lệ. Vui lòng bấm Chọn lại trước khi đặt hàng.");return}
 var btn=$("#f button[type=submit]");btn.disabled=true;btn.textContent="Đang gửi...";
 function reset(){var b=$("#f button[type=submit]");if(b){b.disabled=false;b.textContent="Tạo đơn hàng"}}
 if(!RID)RID="r"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
 var lines=checkedLines.map(function(line){var i=line.item,p=line.product;return p.name+(p.color?" ("+p.color+")":"")+" "+line.resolved.selections.map(function(x){return x.type+": "+x.name}).join(", ")+" x"+i.q});
 api("createOrder",{name:n,phone:ph,address:ad,note:$("#nt").value.trim(),items:checkedLines.map(function(line){var i=line.item,p=line.product,o={id:i.id,q:i.q,preorder:!!p.preorder,options:{}};line.resolved.selections.forEach(function(x){if(x.type==="Chất liệu sợi")o.material=x.name;else if(x.type==="Màu sợi")o.selectedColor=x.name;else o.options[x.type]=x.name});return o}),rid:RID}).then(function(r){
  if(!r.ok){reset();toast(r.error);return}
  if(!orders.some(function(o){return o.code===r.code}))orders.unshift({code:r.code,kind:"order",phone:normPhone(ph),time:Date.now(),total:r.total,items:lines,status:"Mới",preorder:!!r.preorder,leadDays:r.leadDays||0,payStatus:"Chưa thanh toán",paid:0,deposit:0,ticket:"",checked:Date.now()});
  orders=orders.slice(0,30);saveOrders();info={name:n,phone:ph,address:ad};jset("ka_info",info);
  cart=[];saveCart();fresh=r.code;renderCart();renderOrders();setTab("orders");syncOrders(false,r.code)
 }).catch(function(x){reset();toast(netmsg(x)+" Bấm lại để gửi, hệ thống sẽ không tạo đơn trùng.")})}

/* ---- ĐƠN ĐÃ ĐẶT (đơn thường KA- và yêu cầu đặt làm KC-) ---- */
var STEPS=["Mới","Đã xác nhận","Đang làm","Đã giao"],CSTEPS=["Mới","Đã báo giá","Đã xác nhận","Đang làm","Đã giao"];
function sc(s){return{"Mới":"new","Đã báo giá":"ok","Đã xác nhận":"ok","Đang làm":"work","Đã giao":"done","Đã hủy":"cancel"}[s]||"ok"}
function pcls(s){return{"Chưa thanh toán":"p0","Chờ xác nhận tiền cọc":"p1","Đã xác nhận tiền cọc":"p2","Chờ thanh toán phần còn lại":"p3","Đã thanh toán đủ":"p4"}[s]||"p0"}
function prog(steps,status){var i=steps.indexOf(status);if(i<0)i=0;var pct=steps.length>1?Math.round(i/(steps.length-1)*100):0;
 return '<div class="prog" role="img" aria-label="Tiến độ: '+esc(status)+'"><i style="--p:'+pct+'%"></i></div><ol class="stl" style="--n:'+steps.length+'">'+steps.map(function(s,k){return '<li class="'+(k<i?'d':k===i?'c':'')+'">'+esc(s)+'</li>'}).join("")+'</ol>'}
function payLine(o){
 if(o.status==="Đã hủy")return"";
 if(!(o.total>0))return o.kind==="custom"?'<div class="hint">Chờ Kim Anh báo giá qua Zalo, giá sẽ tự hiện ở đây khi có.</div>':"";
 return '<div class="opay"><span class="ps '+pcls(o.payStatus)+'">'+esc(o.payStatus||"Chưa thanh toán")+'</span><span class="hint">'+(o.paid?'Đã thu '+money(o.paid):'')+(o.deposit?(o.paid?' · ':'')+'Cọc '+money(o.deposit):'')+'</span></div>'+
 (o.ticket?'<div class="note">Mã chuyển khoản đang chờ: <b>'+esc(o.ticket)+'</b> <button type="button" class="mini" data-copy="'+esc(o.ticket)+'">Chép</button></div>':'')}
function orderCard(o){
 var custom=o.kind==="custom",cancel=o.status==="Đã hủy",full=o.payStatus==="Đã thanh toán đủ",payable=o.total>0&&!cancel&&!full;
 return '<article class="ord'+(o.code===fresh?' hl':'')+'"><div class="oh"><span><b>'+esc(o.code)+'</b>'+(custom?'<span class="kd">Đặt làm</span>':'')+'</span><span class="st '+sc(o.status)+'">'+esc(o.status)+'</span></div>'+
 '<div class="hint">Đặt lúc '+esc(o.time?fmt(o.time):o.timeText)+(o.checked?' · kiểm tra '+esc(fmt(o.checked)):'')+(o.days?' · dự kiến '+esc(o.days):'')+'</div>'+
 (cancel?'':prog(custom?CSTEPS:STEPS,o.status))+
 '<ul class="il">'+(o.items||[]).map(function(x){return '<li>'+esc(x)+'</li>'}).join("")+'</ul><div class="ot"><span>'+(custom?'Giá báo':'Tổng (chưa gồm ship)')+'</span><span>'+(o.total>0?money(o.total):"Chờ báo giá")+'</span></div>'+payLine(o)+
 '<div class="oacts"><button type="button" class="mini" data-ref="'+esc(o.code)+'">Cập nhật</button>'+(payable?'<button type="button" class="mini red" data-gopay="'+esc(o.code)+'">'+(o.ticket?'Xem mã chuyển khoản':'Đặt cọc / thanh toán')+'</button>':'')+'<a class="mini" href="https://zalo.me/'+esc(CONFIG.zalo)+'" target="_blank" rel="noopener noreferrer">Nhắn Zalo</a><button type="button" class="lnk" data-forget="'+esc(o.code)+'">Xóa khỏi danh sách</button></div></article>'}
function okIcon(){return '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><path d="M12 21 L18 27 L29 14"/></svg>'}
function renderOrders(){
 updateCounts();var box=$("#paneOrders"),h="";
 if(fresh)h+='<div class="okbox">'+okIcon()+'<b>Đã nhận đơn '+esc(fresh)+'</b><p>Kim Anh sẽ liên hệ qua Zalo hoặc điện thoại để chốt thanh toán và vận chuyển. Bạn có thể đặt cọc ngay ở đơn bên dưới.</p><div class="oacts"><button type="button" class="mini red" data-copy="'+esc(fresh)+'">Sao chép mã đơn</button><a class="mini" href="https://zalo.me/'+esc(CONFIG.zalo)+'" target="_blank" rel="noopener noreferrer">Nhắn Zalo</a></div></div>';
 h+='<section class="blk"><h3>Đơn đã đặt'+(orders.length?'<button type="button" class="mini r" data-refall="1">Cập nhật tất cả</button>':'')+'</h3>'+
 (orders.length?orders.map(orderCard).join(""):'<p class="hint">Chưa có đơn nào trên thiết bị này. Sau khi đặt hàng, đơn sẽ hiện ở đây.</p>')+'</section>'+
 '<section class="blk"><h3>Tra cứu đơn khác</h3><form id="tf2"><label for="tc2">Mã đơn (KA-… hoặc KC-…)</label><input id="tc2" placeholder="KA-XXXXXXXX" autocomplete="off" autocapitalize="characters"><label for="tp2">Số điện thoại đặt hàng</label><input id="tp2" inputmode="tel"><br><button class="btn red" type="submit">Tra cứu</button></form><div id="tr2" class="note hidden" role="status"></div></section>';
 box.innerHTML=h}
function apply(o,r){o.status=r.status;o.total=r.total;o.items=r.items||o.items;o.timeText=r.time;o.kind=r.kind||o.kind||"order";
 o.payStatus=r.payStatus||o.payStatus||"Chưa thanh toán";o.paid=r.paid||0;o.deposit=r.deposit||0;o.ticket=r.ticket||"";o.days=r.days||"";o.checked=Date.now()}
function refresh(code,quiet){var o=orders.filter(function(x){return x.code===code})[0];if(!o)return Promise.resolve();
 return trackFull(o.code,o.phone).then(function(r){
  if(!r.ok){if(!quiet)toast(r.error);return}
  apply(o,r);saveOrders();renderOrders();if(!quiet)toast("Đã cập nhật: "+r.status)
 }).catch(function(e){if(!quiet)toast(netmsg(e))})}
/* đồng bộ nền: chỉ làm mới đơn cũ hơn 60 giây, tuần tự để không dồn máy chủ */
function syncOrders(onlyStale,only){var p=Promise.resolve();
 orders.slice(0,10).forEach(function(o){if(only&&o.code!==only)return;if(onlyStale&&o.checked&&Date.now()-o.checked<60000)return;if(o.status==="Đã hủy"||o.status==="Đã giao"&&o.payStatus==="Đã thanh toán đủ")return;
  p=p.then(function(){return refresh(o.code,true)})});return p}
function refreshAll(btn){btn.disabled=true;var p=Promise.resolve();
 orders.slice().forEach(function(o){p=p.then(function(){return refresh(o.code,true)})});
 p.then(function(){toast("Đã cập nhật các đơn")}).then(function(){btn.disabled=false})}
function lookup(code,phone,box){code=String(code||"").trim().toUpperCase();phone=normPhone(phone);
 box.classList.remove("hidden");
 if(!code||!phone){box.textContent="Nhập mã đơn và số điện thoại.";return}
 box.textContent="Đang tra cứu...";
 trackFull(code,phone).then(function(r){
  if(!r.ok){box.textContent=r.error;return}
  var custom=r.kind==="custom",saved=orders.some(function(o){return o.code===code});
  LAST={code:code,phone:phone,r:r};
  var tmp={status:r.status,kind:r.kind,total:r.total,payStatus:r.payStatus,paid:r.paid,deposit:r.deposit,ticket:r.ticket};
  box.innerHTML='<div class="oh"><b>'+esc(code)+(custom?'<span class="kd">Đặt làm</span>':'')+'</b><span class="st '+sc(r.status)+'">'+esc(r.status)+'</span></div>Đặt lúc '+esc(r.time)+(r.days?' · dự kiến '+esc(r.days):'')+
   (r.status==="Đã hủy"?'':prog(custom?CSTEPS:STEPS,r.status))+'<ul class="il">'+(r.items||[]).map(function(x){return '<li>'+esc(x)+'</li>'}).join("")+'</ul><div class="ot"><span>'+(custom?'Giá báo':'Tổng')+'</span><span>'+(r.total>0?money(r.total):"Chờ báo giá")+'</span></div>'+payLine(tmp)+
   '<div class="oacts">'+(saved?'':'<button type="button" class="mini" data-savelast="1">Lưu vào đơn đã đặt</button>')+(r.total>0&&r.status!=="Đã hủy"&&r.payStatus!=="Đã thanh toán đủ"?'<button type="button" class="mini red" data-golast="1">Đặt cọc / thanh toán</button>':'')+'</div>'
 }).catch(function(e){box.textContent=netmsg(e)})}

/* ---- ĐẶT CỌC / THANH TOÁN (đồng bộ ticket ↔ cọc ↔ trạng thái) ---- */
function pbox(h){var e=$("#pr");e.innerHTML=h;e.classList.remove("hidden")}
function tabs(c){$("#vPay").classList.toggle("hidden",c);$("#vCus").classList.toggle("hidden",!c);$("#tbPay").setAttribute("aria-pressed",!c);$("#tbCus").setAttribute("aria-pressed",c)}
function prow(l,v,cp){return '<div class="prow"><span>'+l+'</span><b>'+esc(v)+(cp?' <button type="button" class="mini" data-cp="'+esc(cp)+'">Chép</button>':'')+'</b></div>'}
function showPay(i,cfg){
 var need=i.ticket?i.ticketAmount:Math.max(0,i.deposit-i.paid),h='<div class="note"><div class="payhead"><b>'+esc(i.code)+'</b><span class="ps '+pcls(i.payStatus)+'">'+esc(i.payStatus)+'</span></div>'+
  prow("Tổng đơn",money(i.total))+(i.deposit?prow("Tiền cọc"+(i.depositPercent?" ("+i.depositPercent+"%)":""),money(i.deposit)):"")+(i.paid?prow("Đã thu",money(i.paid)):"")+prow("Còn phải trả",money0(i.due))+(i.method?prow("Hình thức",i.method):"")+'</div>';
 if(i.payStatus==="Đã thanh toán đủ"||i.due<=0){pbox(h+'<div class="okbox">'+okIcon()+'<b>Đã thanh toán đủ</b><p>Cảm ơn bạn! Kim Anh sẽ liên hệ về việc giao hàng.</p></div>');return}
 if(i.ticket){
  h+='<div class="tkbox"><div class="hint">Mã chuyển khoản của bạn</div><div class="tkcode">'+esc(i.ticket)+'</div>'+prow("Số tiền cần chuyển",money(need),String(need));
  if(cfg.bankAccount)h+=prow("Ngân hàng",cfg.bankName)+prow("Số tài khoản",cfg.bankAccount,cfg.bankAccount)+prow("Chủ tài khoản",cfg.bankHolder)+prow("Nội dung CK",i.ticket,i.ticket);
  else h+='<p class="hint">Cửa hàng chưa nhập thông tin ngân hàng, vui lòng nhắn Zalo để nhận số tài khoản.</p>';
  h+='<p><b>Ghi đúng mã '+esc(i.ticket)+'</b> vào nội dung và chuyển đúng '+esc(money(need))+'. Cửa hàng đối chiếu rồi mới xác nhận; trạng thái ở đây tự cập nhật.</p></div>'+
  '<div class="oacts"><button type="button" class="btn" data-rf="1">Làm mới trạng thái</button><button type="button" class="btn" data-cancel="1">Hủy mã chuyển khoản</button></div>';
 }else if(i.deposit>0&&i.paid>=i.deposit){
  h+='<div class="okbox">'+okIcon()+'<b>Đã nhận tiền cọc</b><p>Phần còn lại '+esc(money(i.due))+' thanh toán khi nhận hàng hoặc thống nhất qua Zalo.</p></div>';
 }else if(i.deposit>0){
  h+='<p>Cần đặt cọc <b>'+esc(money(need))+'</b> để Kim Anh bắt đầu làm.</p><div class="oacts"><button type="button" class="btn red" data-tk="1">Đặt cọc: tạo mã chuyển khoản</button><button type="button" class="btn" data-paid="COD">Thanh toán khi nhận (COD)</button></div>';
 }else{
  h+='<p class="note">Đơn này không yêu cầu đặt cọc. Bạn có thể chọn COD hoặc nhắn Zalo để thống nhất cách thanh toán.</p><div class="oacts"><button type="button" class="btn" data-paid="COD">Thanh toán khi nhận (COD)</button><a class="btn" href="https://zalo.me/'+esc(CONFIG.zalo)+'" target="_blank" rel="noopener noreferrer">Nhắn Zalo</a></div>';
 }
 if(cfg.payNote)h+='<p class="hint">'+esc(cfg.payNote)+'</p>';
 pbox(h)}
function pollPay(on){clearInterval(PTIMER);PTIMER=null;if(on){var n=0;PTIMER=setInterval(function(){if(document.hidden||!PC||++n>90)return n>90?pollPay(false):0;loadPay(PC.c,PC.p,true)},20000)}}
function loadPay(code,phone,quiet){
 code=String(code||"").trim().toUpperCase();phone=normPhone(phone);
 if(!code||!phone){pbox("Nhập mã đơn và số điện thoại.");return Promise.resolve()}
 if(!quiet)pbox("Đang tải...");
 return Promise.all([api("payInfo",code,phone),api("getPayConfig").catch(function(){return{}})]).then(function(r){
  if(!r[0].ok){pollPay(false);if(!quiet)pbox(esc(r[0].error));return}
  PC={c:code,p:phone};showPay(r[0],r[1]);pollPay(!!r[0].ticket);
  var o=orders.filter(function(x){return x.code===code})[0];if(o){o.payStatus=r[0].payStatus;o.paid=r[0].paid;o.deposit=r[0].deposit;o.ticket=r[0].ticket;saveOrders();renderOrders()}
 }).catch(function(x){if(!quiet)pbox(esc(netmsg(x)))})}
function gotoPay(code,phone){closeP();$("#pc").value=code;$("#pp").value=phone;tabs(false);
 var s=$("#thanh-toan");if(s)s.scrollIntoView({behavior:"smooth",block:"start"});loadPay(code,phone)}

/* ---- sự kiện chung ---- */
document.addEventListener("click",function(e){var t=e.target.closest("button,.scrim,[data-close]");if(!t)return;var d=t.dataset;
 if(t.id==="scrim"||t.hasAttribute("data-close"))closeP();
 else if(t.id==="openCart"||t.id==="mbCart")openCart("cart");
 else if(t.id==="openOrders"||t.id==="mbOrders")openCart("orders");
 else if(t.id==="menuBtn"||t.id==="mbMenu")toggleMenu();
 else if(d.open)openCart(d.open);
 else if(t.id==="retry")loadProducts();
 else if(d.tab)setTab(d.tab);
 else if(d.cat){cur=d.cat;renderFilters();renderGrid(true)}
 else if(d.view)view(d.view);
 else if(d.cq)qchg(d.qid,+d.cq);
 else if(d.addq)add(d.addq,qv(d.addq));
 else if(d.buy){if(add(d.buy,qv(d.buy)))openCart("cart")}
 else if(d.add){if(add(d.add))openCart("cart")}
  else if(d.addcustom){var p=find(d.addcustom),sel=[],valid=true,opts=$("#detailBody").querySelectorAll("[data-opt]");opts.forEach(function(s){if(!s.value){valid=false;return}var type=s.dataset.opt,label=type.indexOf("custom:")===0?type.slice(7):type==="material"?"Chất liệu sợi":"Màu sợi",option=s.options[s.selectedIndex],price=Number(option.dataset.price)||0;sel.push({type:label,name:s.value,price:price})});
   if(!valid){toast("Vui lòng chọn đầy đủ tùy biến");return}
   var existing=cart.filter(function(x){return x.id===p.id})[0];if(existing){existing.selections=sel;existing.q=Math.max(1,existing.q)}else cart.push({id:p.id,q:1,selections:sel});
   saveCart();renderCart();closeP();openCart("cart");toast("Đã thêm sản phẩm tùy biến vào giỏ")}
 else if(d.inc)chg(d.inc,1);else if(d.dec)chg(d.dec,-1);else if(d.rm)rm(d.rm);
 else if(d.ref)refresh(d.ref);
 else if(d.refall)refreshAll(t);
 else if(d.copy)copy(d.copy);
 else if(d.gopay){var o=orders.filter(function(x){return x.code===d.gopay})[0];if(o)gotoPay(o.code,o.phone)}
 else if(d.golast&&LAST)gotoPay(LAST.code,LAST.phone);
 else if(d.forget){if(confirm("Xóa đơn "+d.forget+" khỏi danh sách trên thiết bị này? Đơn vẫn còn ở cửa hàng.")){orders=orders.filter(function(o){return o.code!==d.forget});saveOrders();renderOrders()}}
 else if(d.savelast&&LAST){var r=LAST.r;orders.unshift({code:LAST.code,kind:r.kind||"order",phone:LAST.phone,time:0,timeText:r.time,total:r.total,items:r.items,status:r.status,payStatus:r.payStatus||"Chưa thanh toán",paid:r.paid||0,deposit:r.deposit||0,ticket:r.ticket||"",days:r.days||"",checked:Date.now()});saveOrders();renderOrders();toast("Đã lưu vào đơn đã đặt")}
 else if(d.var){var p=find(d.var);if(p){SEL[gkey(p)]=p.id;renderGrid(false)}}
 else if(d.qv)qvOpen(d.qv)});
document.addEventListener("submit",function(e){var id=e.target.id;
 if(id==="f")submit(e);
 else if(id==="tf"){e.preventDefault();lookup($("#tc").value,$("#tp").value,$("#tr"))}
 else if(id==="tf2"){e.preventDefault();lookup($("#tc2").value,$("#tp2").value,$("#tr2"))}
 else if(id==="pf"){e.preventDefault();loadPay($("#pc").value,$("#pp").value)}
 else if(id==="cf"){e.preventDefault();sendCustom()}});
document.addEventListener("keydown",function(e){if(e.key==="Escape"){if(!qvm.hidden)qvClose();else closeP()}});
$("#qsI").addEventListener("input",function(){qs=this.value;renderGrid(false)});
$("#srtI").addEventListener("change",function(){srt=this.value;renderGrid(true)});
$("#tbPay").onclick=function(){tabs(false)};$("#tbCus").onclick=function(){tabs(true)};
$("#pr").addEventListener("click",function(e){var t=e.target.closest("button");if(!t||!PC)return;var d=t.dataset;
 if(d.cp)return copy(d.cp);
 if(d.rf){t.disabled=true;return loadPay(PC.c,PC.p).then(function(){toast("Đã làm mới")})}
 function act(fn,args,msg){t.disabled=true;api.apply(null,[fn].concat(args)).then(function(r){
  if(r&&r.ok===false){toast(r.error);t.disabled=false;return}toast(msg(r));loadPay(PC.c,PC.p)}).catch(function(x){toast(netmsg(x));t.disabled=false})}
 if(d.tk)act("createTicket",[PC.c,PC.p],function(r){return "Đã tạo mã "+r.ticket});
 else if(d.cancel){if(confirm("Hủy mã chuyển khoản này? Bạn có thể tạo mã mới sau."))act("cancelTicket",[PC.c,PC.p],function(){return "Đã hủy mã chuyển khoản"})}
 else if(d.paid)act("reportPaid",[PC.c,PC.p,d.paid],function(){return "Đã báo cho cửa hàng"})});
$("#cr").addEventListener("click",function(e){var t=e.target.closest("button");if(!t)return;if(t.dataset.cp)copy(t.dataset.cp);if(t.dataset.openorders)openCart("orders")});
function sendCustom(){var b=$("#cf button[type=submit]"),ph=normPhone($("#cp").value),cr=$("#cr");
 cr.classList.remove("hidden");
 if(!validVNPhone(ph)){cr.textContent="Nhập số di động 10 số, đầu 03, 05, 07, 08 hoặc 09 (có thể nhập +84).";return}
 b.disabled=true;
 var model=$("#cm").value.trim(),qty=$("#cu").value;
 api("createCustom",{name:$("#cn").value,phone:ph,model:model,color:$("#cl").value,size:$("#cs").value,strap:$("#cq2").value,qty:qty,note:$("#cv").value}).then(function(r){
  b.disabled=false;cr.classList.remove("hidden");if(!r.ok){cr.textContent=r.error;return}
  orders.unshift({code:r.code,kind:"custom",phone:normPhone(ph),time:Date.now(),total:0,items:[(model||"Đặt làm")+" x"+qty],status:"Mới",payStatus:"Chưa thanh toán",paid:0,deposit:0,ticket:"",checked:Date.now()});
  orders=orders.slice(0,30);saveOrders();renderOrders();
  cr.innerHTML='Đã gửi yêu cầu. Mã của bạn: <b>'+esc(r.code)+'</b> <button type="button" class="mini" data-cp="'+esc(r.code)+'">Chép</button><br>Kim Anh sẽ báo giá và thời gian làm qua Zalo. Giá báo sẽ tự hiện trong “Đơn đã đặt”; khi có giá, bấm “Đặt cọc / thanh toán”.<div class="oacts"><button type="button" class="mini red" data-openorders="1">Xem đơn đã đặt</button></div>';$("#cf").reset();$("#cu").value=1
 }).catch(function(x){b.disabled=false;cr.classList.remove("hidden");cr.textContent=netmsg(x)})}

/* ---- Xem nhanh ---- */
var qvm=document.createElement("div");qvm.id="qvm";qvm.hidden=true;qvm.setAttribute("role","dialog");qvm.setAttribute("aria-modal","true");qvm.setAttribute("aria-label","Xem nhanh sản phẩm");document.body.appendChild(qvm);
var QQ=1;
function qvOpen(id){var p=find(id);if(!p)return;QQ=1;var out=p.stock<=0&&!p.preorder;
 qvm.innerHTML='<div class="bx"><button type="button" class="mini" data-qx style="position:absolute;right:12px;top:12px;z-index:1">Đóng ✕</button><div>'+pic(p)+'</div><div><h3>'+esc(p.name)+'</h3><p class="muted">Mã: '+esc(p.id)+' · '+esc(p.color)+'</p>'+sws(p,"data-qvv")+'<p class="price">'+money(p.price)+'</p>'+stk(p)+
 (out?'':'<div class="qty"><button type="button" data-qd="-1" aria-label="Giảm">−</button><span id="qvq" aria-live="polite">1</span><button type="button" data-qd="1" aria-label="Tăng">+</button></div><div class="cbtns" style="margin-top:8px"><button class="btn" type="button" data-qa="'+esc(p.id)+'">Thêm vào giỏ</button><button class="btn red" type="button" data-qb="'+esc(p.id)+'">Đặt mua</button></div>')+
 '<button class="lnk" type="button" data-qd2="'+esc(p.id)+'">Xem chi tiết</button></div></div>';qvm.hidden=false;document.body.classList.add("lock");qvm.querySelector("[data-qx]").focus({preventScroll:true})}
function qvClose(){qvm.hidden=true;qvm.innerHTML="";if(!$(".panel.on"))document.body.classList.remove("lock")}
qvm.addEventListener("click",function(e){var t=e.target.closest("button")||e.target;if(t===qvm||(t.hasAttribute&&t.hasAttribute("data-qx")))return qvClose();
 if(t.dataset.qvv)return qvOpen(t.dataset.qvv);
 if(t.dataset.qd){var a=qvm.querySelector("[data-qa]"),p=a&&find(a.dataset.qa),m=p?Math.min(20,p.stock):1;QQ=Math.max(1,Math.min(m,QQ+Number(t.dataset.qd)));$("#qvq").textContent=QQ;return}
 if(t.dataset.qa){add(t.dataset.qa,QQ);return qvClose()}
 if(t.dataset.qb){add(t.dataset.qb,QQ);qvClose();return openCart("cart")}
 if(t.dataset.qd2){var id=t.dataset.qd2;qvClose();return view(id)}});

/* ---- Cuộn: thanh header thu gọn, menu sáng theo mục đang xem, hiệu ứng xuất hiện ---- */
(function(){var tick=false;
 window.addEventListener("scroll",function(){if(tick)return;tick=true;requestAnimationFrame(function(){document.documentElement.classList.toggle("sc",window.scrollY>16);tick=false})},{passive:true});
 var ids=["cua-hang","che-tac","thanh-toan","tra-cuu","lien-he"];
 function mark(id){$$('nav.main a,.mlist a,#mbar a').forEach(function(a){var h=a.getAttribute("href");if(h&&h.charAt(0)==="#"&&h!=="#top")a.setAttribute("aria-current",h==="#"+id?"true":"false")})}
 if("IntersectionObserver" in window){var so=new IntersectionObserver(function(es){es.forEach(function(x){if(x.isIntersecting)mark(x.target.id)})},{rootMargin:"-45% 0px -50% 0px"});
  ids.forEach(function(i){var s=document.getElementById(i);s&&so.observe(s)})}
 reveal(document);
 document.addEventListener("visibilitychange",function(){if(!document.hidden){if($("#cart").classList.contains("on")&&tab==="orders")syncOrders(true);if(PC&&PTIMER)loadPay(PC.c,PC.p,true)}});
 window.addEventListener("offline",function(){toast("Bạn đang offline")});window.addEventListener("online",function(){toast("Đã có mạng lại");if(!CONFIG.products.length)loadProducts()});
})();

/* ---- khởi động ---- */
$$("[data-feat]").forEach(function(e){if(!feat(e.dataset.feat))e.classList.add("hidden")});
if(!feat("custom"))tabs(false);
$("#zl").href=$("#zaloMenu").href="https://zalo.me/"+CONFIG.zalo;
if(info.phone){$("#pp").value=info.phone;$("#tp").value=info.phone;$("#cp").value=info.phone}
if(info.name)$("#cn").value=info.name;
renderFilters();renderGrid();renderCart();renderOrders();loadProducts();
api("getGroups").then(function(m){GRP=m||{};if(CONFIG.products.length)renderGrid(false)}).catch(function(){});
