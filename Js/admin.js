var $=function(s){return document.querySelector(s)};
var S=['Mới','Đã xác nhận','Đang làm','Đã giao','Đã hủy'],CS=['Mới','Đã báo giá','Đã xác nhận','Đang làm','Đã giao','Đã hủy'];
var PS=['Chưa thanh toán','Chờ xác nhận tiền cọc','Đã xác nhận tiền cọc','Chờ thanh toán phần còn lại','Đã thanh toán đủ'];
var TABS=[['dash','📊','Tổng quan'],['orders','🧾','Đơn hàng'],['custom','🪡','Đặt làm'],['tickets','🎫','Cọc'],['prods','👜','Sản phẩm'],['cfg','⚙️','Cài đặt']];
var KEY='',tab='dash',D={},F={orders:'Tất cả',custom:'Tất cả'},editing=null,seq=0;

function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function vnd(n){return (Number(n)||0).toLocaleString('vi-VN')+' ₫'}
function money(n){return n>0?vnd(n):'Chờ báo giá'}
function toast(t){var e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(function(){e.classList.remove('on')},2400)}
function msg(e){return (e&&e.message?e.message:String(e)).replace(/^Error:\s*/,'')}
function imgUrl(i){return !i?'':/^http/.test(i)?i:/^[\w\-]+\.(jpe?g|png|webp)$/i.test(i)?'images/'+i:'https://drive.google.com/thumbnail?id='+i+'&sz=w200'}
function call(fn){var a=[].slice.call(arguments,1),API=(window.KA_CONFIG||{}).API_URL||'';
 if(!API||/DAN_|DÁN/.test(API))return Promise.reject(new Error('Chưa cấu hình API_URL trong config.js'));
 var ac=window.AbortController?new AbortController():null,t=setTimeout(function(){ac&&ac.abort()},30000);
 return fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({fn:fn,args:[KEY].concat(a)}),signal:ac?ac.signal:undefined})
  .then(function(r){return r.json()}).then(function(j){clearTimeout(t);if(j&&j.__err)throw new Error(j.__err);return j},function(e){clearTimeout(t);throw (e&&e.name==='AbortError'?new Error('Lỗi mạng, hãy thử lại.'):e)})}
function find(list,code){return (D[list]||[]).filter(function(x){return x.code===code})[0]}

/* ---------- Đăng nhập (giữ nguyên cách cũ) ---------- */
function enter(k){KEY=k;return call('adminLogin').then(function(){
 try{sessionStorage.setItem('ka_k',k)}catch(e){}
 $('#login').classList.add('hide');$('#app').classList.remove('hide');buildNav();return go(tab)})}
$('#lf').addEventListener('submit',function(e){e.preventDefault();$('#le').textContent='';
 enter($('#k').value).catch(function(x){KEY='';$('#le').textContent=msg(x)})});
$('#out').onclick=function(){KEY='';try{sessionStorage.removeItem('ka_k')}catch(e){}location.reload()};
try{var sk=sessionStorage.getItem('ka_k');if(sk)enter(sk).catch(function(){KEY=''})}catch(e){}

/* ---------- Menu ---------- */
function buildNav(){
 $('#nav').innerHTML=TABS.map(function(t){return '<button data-tab="'+t[0]+'"><i>'+t[1]+'</i><span>'+t[2]+'</span></button>'}).join('');
 $('#nav').onclick=function(e){var b=e.target.closest('[data-tab]');if(b){editing=null;go(b.dataset.tab);scrollTo(0,0)}}}
function markNav(){
 document.querySelectorAll('[data-tab]').forEach(function(b){b.classList.toggle('on',b.dataset.tab===tab);b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false')});
 var n=D.dash&&D.dash.pendingTickets||0,tb=$('[data-tab=tickets]'),old=tb&&tb.querySelector('.dot');
 if(old)old.remove();if(tb&&n){var d=document.createElement('span');d.className='dot';d.textContent=n;tb.appendChild(d)}}

/* ---------- Tải dữ liệu theo tab ---------- */
function loaders(t){return {
 dash:[['dash','adminOverview']],orders:[['orders','adminListOrders']],custom:[['custom','adminListCustom']],
 tickets:[['tickets','adminListTickets']],prods:[['prods','adminListProducts'],['groups','adminListGroups']],cfg:[['cfg','adminGetConfig']]}[t]}
function go(t,quiet){tab=t;var my=++seq;markNav();
 if(!quiet)$('#main').innerHTML='<div class="sk"></div><div class="sk"></div><div class="sk"></div>';
 var jobs=loaders(t);if(t!=='dash')jobs=jobs.concat([['dash','adminOverview']]); // để cập nhật chấm đỏ ở menu
 return Promise.all(jobs.map(function(j){return call(j[1]).catch(function(e){if(j[0]==='groups'||j[0]==='dash')return D[j[0]];throw e}).then(function(r){D[j[0]]=r})}))
  .then(function(){if(my===seq)render()}).catch(function(e){if(my===seq){$('#main').innerHTML='<div class="card"><b>Không tải được dữ liệu</b><p class="muted">'+esc(msg(e))+'</p><button data-a="retry">Thử lại</button></div>'}})}
function render(){markNav();
 $('#main').innerHTML={dash:dash,orders:function(){return docs('orders')},custom:function(){return docs('custom')},tickets:tickets,prods:prods,cfg:cfg}[tab]();
 document.querySelectorAll('.card').forEach(function(c,i){c.style.setProperty('--i',Math.min(i,12))})}
function run(p,ok,after){return p.then(function(r){toast(ok||'Đã lưu');if(after)after(r);return go(tab,true)}).catch(function(e){toast(msg(e));go(tab,true)})}

/* ---------- Tổng quan ---------- */
function dash(){var o=D.dash,low=o.lowStock||[];
 function s(l,v,t){return '<div class="card'+(t?' go" data-go="'+t:'')+'">'+l+'<b>'+v+'</b></div>'}
 return '<h2>Tổng quan</h2><div class="stats">'+
 s('Đơn mới',o.orders.fresh,'orders')+s('Đang xử lý',o.orders.processing,'orders')+s('Đã giao',o.orders.delivered)+
 s('Đặt làm mới',o.custom.fresh,'custom')+s('Chờ báo giá',o.quotesPending,o.custom.fresh?'custom':'orders')+s('Cọc chờ xác nhận',o.pendingTickets,'tickets')+
 s('Doanh thu đã giao',vnd(o.revenue))+s('Đã thu thực tế',vnd(o.collected))+'</div>'+
 '<div class="card"><b>Sắp hết hàng (còn 0–1)</b><br>'+(low.length?low.map(function(p){return esc(p.name)+' ('+p.stock+')'}).join('<br>'):'<span class="muted">Không có.</span>')+'</div>'+
 '<p class="muted">Doanh thu chưa gồm phí ship. Phiên bản backend '+esc(o.version)+'.</p>'}

/* ---------- Đơn thường + Đặt làm dùng chung khối thanh toán ---------- */
function badgeCls(s){return s==='Mới'?'n':s==='Đã giao'?'g':s==='Đã hủy'?'x':s==='Đã báo giá'?'o':''}
function payBlock(o){var pct=o.total>0?Math.min(100,Math.round(o.paid*100/o.total)):0,dm={percent:' (cọc riêng '+o.depValue+'%)',amount:' (cọc riêng)',none:' (không cọc)'}[o.depMode]||'';
 return '<div class="sec"><div class="top"><b>Thanh toán</b><span class="badge '+(o.payStatus===PS[4]?'g':o.payStatus===PS[1]?'o':'x')+'">'+esc(o.payStatus)+'</span></div>'+
 '<div class="bar"><i style="width:'+pct+'%"></i></div>'+
 '<div class="muted">Đã thu '+vnd(o.paid)+' / '+vnd(o.total)+' · Cọc '+(o.deposit?vnd(o.deposit):'không yêu cầu')+dm+(o.method?' · '+esc(o.method):'')+'</div>'+
 (o.status==='Đã hủy'?'':'<div class="acts"><button class="sm" data-a="dep" data-c="'+esc(o.code)+'">Đặt cọc</button><button class="sm" data-a="rec" data-c="'+esc(o.code)+'">Thu tiền</button>'+
 '<select aria-label="Trạng thái thanh toán" data-pay="'+esc(o.code)+'">'+PS.map(function(x){return '<option'+(x===o.payStatus?' selected':'')+'>'+x+'</option>'}).join('')+'</select></div>')+'</div>'}
function docs(kind){var isC=kind==='custom',L=D[kind]||[],f=F[kind],list=L.filter(function(o){return f==='Tất cả'||o.status===f}),ST=isC?CS:S;
 var h='<h2>'+(isC?'Yêu cầu đặt làm':'Đơn hàng')+'</h2><div class="seg" role="group" aria-label="Lọc">'+['Tất cả'].concat(ST).map(function(s){return '<button class="sm'+(s===f?' on':'')+'" data-f="'+s+'">'+s+'</button>'}).join('')+'</div>';
 return h+(list.length?'<div class="list">'+list.map(function(o){
  var c=esc(o.code),det=isC?'<div><b>'+esc(o.model||'Đặt làm')+'</b> · '+esc(o.color)+' · '+esc(o.size)+' · dây: '+esc(o.strap)+' · SL '+esc(o.qty)+'</div>':'<div>'+esc(o.address)+'</div><div>'+o.items.map(esc).join('<br>')+'</div>';
  var quote=o.status==='Đã hủy'?'':isC?
   '<div class="sec"><b>Báo giá</b><div class="grid2"><div><label>Giá (₫)</label><input type="number" min="0" step="1000" id="q-'+c+'" value="'+(o.quote||'')+'"></div><div><label>Thời gian làm</label><input id="d-'+c+'" value="'+esc(o.days)+'" placeholder="7 ngày"></div></div><div class="acts"><button class="sm red" data-a="qc" data-c="'+c+'">'+(o.quote>0?'Cập nhật giá':'Gửi báo giá')+'</button></div></div>':
   (o.total>0?'':'<div class="sec"><b>Báo giá đơn</b><div class="acts"><input type="number" min="1000" step="1000" id="q-'+c+'" value="'+(o.total||'')+'" placeholder="Tổng tiền (₫)"><button class="sm red" data-a="qo" data-c="'+c+'">Báo giá</button></div></div>');
  return '<div class="card"><div class="top"><b>'+c+'</b><span class="muted">'+esc(o.time)+'</span><span class="badge '+badgeCls(o.status)+'">'+esc(o.status)+'</span></div>'+
  '<div>'+esc(o.name)+' · <a href="tel:'+esc(o.phone)+'">'+esc(o.phone)+'</a> · <a href="https://zalo.me/'+esc(o.phone)+'" target="_blank" rel="noopener noreferrer">Zalo</a></div>'+det+
  (o.note?'<div class="muted">Ghi chú: '+esc(o.note)+'</div>':'')+(isC&&o.days?'<div class="muted">Dự kiến: '+esc(o.days)+'</div>':'')+
  '<div><b>'+money(o.total)+'</b></div>'+
  (o.total>0?payBlock(o):'')+quote+
  (o.status==='Đã hủy'?'':'<label>Đổi trạng thái</label><select data-st="'+c+'" data-k="'+kind+'">'+ST.map(function(s){return '<option'+(s===o.status?' selected':'')+'>'+s+'</option>'}).join('')+'</select>')+'</div>'}).join('')+'</div>':'<div class="card">Chưa có mục nào ở trạng thái này.</div>')}

/* ---------- Ticket cọc ---------- */
function tickets(){var L=D.tickets||[],pend=L.filter(function(t){return t.status==='Chờ xác nhận'}),rest=L.filter(function(t){return t.status!=='Chờ xác nhận'});
 function card(t,p){var id=esc(t.ticket);return '<div class="card"><div class="top"><b>'+id+'</b><span class="muted">'+esc(t.time)+'</span><span class="badge '+(p?'o':t.status==='Đã xác nhận'?'g':'x')+'">'+esc(t.status)+'</span></div>'+
  '<div>Đơn <b>'+esc(t.code)+'</b> · '+esc(t.name)+' · <a href="tel:'+esc(t.phone)+'">'+esc(t.phone)+'</a></div>'+
  '<div class="muted">Tổng '+vnd(t.total)+' · Cọc yêu cầu '+vnd(t.deposit)+' · Đã thu '+vnd(t.paid)+' · '+esc(t.payStatus)+'</div>'+
  (p?'<label for="a-'+id+'">Số tiền thực nhận (₫) — sửa nếu khách chuyển khác</label><input type="number" min="1" id="a-'+id+'" value="'+t.amount+'"><div class="acts"><button class="sm green" data-a="tok" data-t="'+id+'">Xác nhận đã nhận</button><button class="sm" data-a="tno" data-t="'+id+'">Từ chối</button></div>':'<div><b>'+vnd(t.amount)+'</b></div>')+'</div>'}
 return '<h2>Ticket đặt cọc</h2>'+(pend.length?'<div class="list">'+pend.map(function(t){return card(t,1)}).join('')+'</div>':'<div class="card">Không có ticket nào đang chờ. Khi khách bấm chuyển khoản, ticket sẽ hiện ở đây.</div>')+
 (rest.length?'<h2 style="margin-top:20px">Đã xử lý</h2><div class="list">'+rest.slice(0,40).map(function(t){return card(t,0)}).join('')+'</div>':'')}

/* ---------- Sản phẩm ---------- */
function prods(){if(editing)return form();var g=D.groups||{};
 return '<h2>Sản phẩm</h2><button class="red" data-a="addp">Thêm sản phẩm</button><br><br><div class="list">'+
 D.prods.map(function(p){return '<div class="card prow"><img src="'+esc(imgUrl(p.img))+'" alt="" loading="lazy"><div><b>'+esc(p.name)+'</b><br><span class="muted">'+esc(p.cat)+' · '+esc(p.color)+' · '+money(p.price)+' · Tồn: '+(p.stock===''?'không giới hạn':p.stock)+(g[p.id]?' · Nhóm: '+esc(g[p.id]):'')+(p.preorder?' · Nhận đặt trước':'')+(p.active?'':' · ĐANG ẨN')+'</span></div><div><button class="sm" data-edit="'+esc(p.id)+'">Sửa</button> <button class="sm" data-a="delp" data-id="'+esc(p.id)+'">Ẩn/Xóa</button></div></div>'}).join('')+'</div>'}
function optionRows(kind,items){return (items||[]).map(function(x){return '<div class="option-row"><input data-opt-name placeholder="Tên lựa chọn" value="'+esc(x.name)+'"><input data-opt-price type="number" min="0" step="1000" placeholder="Phụ thu (₫)" value="'+(Number(x.price)||0)+'"><button type="button" class="sm" data-a="rmrow">Bỏ</button></div>'}).join('')}
function customGroups(items){return (items||[]).map(function(x){var choices=(x.choices||[]).map(function(c){return c.name+' | '+(Number(c.price)||0)}).join('\n');return '<div class="custom-group card"><label>Tên phần tùy chọn</label><input data-group-name placeholder="Ví dụ: Lót túi" value="'+esc(x.name)+'"><label>Các lựa chọn (mỗi dòng: Tên | Phụ thu)</label><textarea data-group-choices rows="3" placeholder="Không | 0&#10;Có | 20000">'+esc(choices)+'</textarea><button type="button" class="sm" data-a="rmgroup">Xóa mục này</button></div>'}).join('')}
function form(){var p=editing,g=(D.groups||{})[p.id]||'';
 return '<h2>'+(p.id?'Sửa sản phẩm':'Thêm sản phẩm')+'</h2><p class="muted">Điền thông tin cơ bản trước. Các phần tùy chọn bên dưới không bắt buộc — bạn có thể bỏ qua nếu sản phẩm không có lựa chọn thêm.</p><form class="card" id="pf"><h3>1. Thông tin sản phẩm</h3><label for="n">Tên sản phẩm</label><input id="n" required value="'+esc(p.name)+'" placeholder="Ví dụ: Túi hoa len handmade">'+
 '<div class="grid2"><div><label for="c">Danh mục</label><input id="c" value="'+esc(p.cat)+'" placeholder="Túi xách, móc khóa..."></div><div><label for="co">Màu hiển thị</label><input id="co" value="'+esc(p.color)+'" placeholder="Kem, nâu..."></div>'+ 
 '<div><label for="pr">Giá bán (₫)</label><input id="pr" type="number" min="0" step="1000" value="'+(p.price||0)+'"></div><div><label for="s">Số lượng còn</label><input id="s" type="number" min="0" value="'+esc(p.stock)+'" placeholder="Để trống nếu không giới hạn"></div>'+ 
 '<div><label for="im">Ảnh sản phẩm (link hoặc ID Drive)</label><input id="im" value="'+esc(p.img)+'" placeholder="Dán liên kết ảnh vào đây"></div><div><label for="h">Mã màu trang trí (có thể bỏ trống)</label><input id="h" value="'+esc(p.hex||'#5B3A24')+'" placeholder="#5B3A24"></div></div>'+ 
 '<label for="no">Mô tả sản phẩm</label><textarea id="no" rows="3" placeholder="Mô tả kiểu dáng, kích thước, cách bảo quản...">'+esc(p.note)+'</textarea><label><input type="checkbox" id="ac"'+(p.active?' checked':'')+'> Đang bán và hiển thị trên cửa hàng</label>'+ 
 '<div class="sec"><h3>2. Chất liệu khách được chọn</h3><p class="muted">Ví dụ: Cotton không phụ thu; Milk Cotton phụ thu 15.000₫. Không có lựa chọn thì để trống.</p><div id="materials-list">'+optionRows('materials',p.materials)+'</div><button type="button" class="sm" data-a="addmat">＋ Thêm chất liệu</button></div>'+ 
 '<div class="sec"><h3>3. Màu sợi khách được chọn</h3><p class="muted">Nhập tên màu và phụ thu nếu có.</p><div id="colors-list">'+optionRows('colors',p.colors)+'</div><button type="button" class="sm" data-a="addcolor">＋ Thêm màu sợi</button></div>'+ 
 '<div class="sec"><h3>4. Tùy chọn thêm</h3><p class="muted">Dùng cho các yêu cầu như lót túi, thêm khóa kéo, thêu tên. Mỗi lựa chọn viết một dòng theo dạng: <b>Tên lựa chọn | Phụ thu</b>.</p><div id="custom-list">'+customGroups(p.customOptions)+'</div><button type="button" class="sm" data-a="addgroup">＋ Thêm nhóm tùy chọn</button></div>'+ 
 '<div class="sec"><h3>5. Nhận đơn đặt trước</h3><label><input type="checkbox" id="preorder"'+(p.preorder?' checked':'')+'> Cho phép khách đặt trước khi hết hàng</label><label for="leadDays">Thời gian dự kiến hoàn thành (ngày)</label><input id="leadDays" type="number" min="0" max="365" value="'+(p.leadDays||0)+'" placeholder="Ví dụ: 5"><p class="muted">Bật mục này nếu bạn vẫn nhận làm khi sản phẩm tạm hết hàng.</p></div>'+ 
 '<div class="sec"><label for="gr">Nhóm sản phẩm cùng mẫu (không bắt buộc)</label><input id="gr" value="'+esc(g)+'" placeholder="Ví dụ: tui-hoa-noi"></div><div class="acts"><button class="red" type="submit">Lưu sản phẩm</button><button type="button" data-a="cx">Hủy</button></div></form>'}

/* ---------- Cài đặt cọc / ngân hàng ---------- */
function cfg(){var c=D.cfg;function f(k,l,h,t){return '<label for="f-'+k+'">'+l+'</label>'+(t?'<textarea id="f-'+k+'" rows="2">'+esc(c[k])+'</textarea>':'<input id="f-'+k+'" value="'+esc(c[k])+'" placeholder="'+(h||'')+'">')}
 return '<h2>Cài đặt thanh toán</h2><form class="card" id="cf">'+f('depositPercent','% cọc mặc định của cửa hàng (trống = không cọc)','30')+
 '<p class="muted">Từng đơn vẫn chỉnh được cọc riêng (theo %, số tiền hoặc không cọc) trong mục Đơn hàng / Đặt làm.</p>'+
 f('bankName','Ngân hàng')+f('bankAccount','Số tài khoản')+f('bankHolder','Chủ tài khoản')+f('payNote','Ghi chú thanh toán',0,1)+f('quoteNote','Ghi chú báo giá',0,1)+f('allowPreorder','Cho phép đặt trước toàn cửa hàng (true/false)','true')+f('storeNotice','Thông báo cửa hàng',0,1)+
 '<br><button class="red" type="submit">Lưu cài đặt</button></form>'}

/* ---------- Hộp thoại ---------- */
function modal(title,body,okText,onOk){var m=document.createElement('div');m.className='mod';
 m.innerHTML='<div role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><h2>'+esc(title)+'</h2>'+body+'<div class="acts" style="margin-top:14px"><button class="red" id="mok">'+okText+'</button><button id="mno">Hủy</button></div></div>';
 document.body.appendChild(m);var first=m.querySelector('input,select');if(first)first.focus();
 function close(){m.remove()}
 m.onclick=function(e){if(e.target===m)close()};m.querySelector('#mno').onclick=close;
 m.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
 m.querySelector('#mok').onclick=function(){if(onOk(m)!==false)close()}}
function depModal(o){
 modal('Đặt cọc cho '+o.code,'<p class="muted">Tổng đơn '+vnd(o.total)+'. Chọn cách tính cọc riêng cho đơn này.</p>'+
 '<label for="dm">Kiểu cọc</label><select id="dm"><option value="">Theo mặc định cửa hàng</option><option value="percent">Theo % đơn hàng</option><option value="amount">Số tiền cố định</option><option value="none">Không cần cọc</option></select>'+
 '<label for="dv" id="dl">Giá trị</label><input id="dv" type="number" min="0" step="any"><p class="muted" id="dp"></p>',
 'Lưu cọc',function(m){var mode=m.querySelector('#dm').value,v=m.querySelector('#dv').value;
  run(call('adminSetDeposit',o.code,mode,v),'Đã lưu tiền cọc')});
 var m=$('.mod'),dm=m.querySelector('#dm'),dv=m.querySelector('#dv');
 function upd(){var md=dm.value,v=Number(dv.value)||0;dv.parentNode.querySelector('#dl').textContent=md==='percent'?'Phần trăm (%)':'Số tiền (₫)';
  dv.disabled=(md===''||md==='none');m.querySelector('#dp').textContent=md==='percent'&&v?'= '+vnd(Math.round(o.total*v/100)):md==='amount'&&v?'= '+Math.round(v*100/o.total)+'% đơn':''}
 dm.value=o.depMode||'';dv.value=o.depValue||'';dm.onchange=upd;dv.oninput=upd;upd()}
function recModal(o){
 modal('Thu tiền '+o.code,'<p class="muted">Đã thu '+vnd(o.paid)+' / '+vnd(o.total)+' (còn '+vnd(Math.max(0,o.total-o.paid))+').</p>'+
 '<label for="ra">Số tiền (₫)</label><input id="ra" type="number" min="0" step="1000" value="'+Math.max(0,(o.deposit||0)-o.paid||o.total-o.paid)+'"><label for="rm">Cách ghi</label><select id="rm"><option value="add">Cộng thêm vào đã thu</option><option value="set">Đặt lại tổng đã thu</option></select>',
 'Ghi nhận',function(m){run(call('adminRecordPayment',o.code,m.querySelector('#ra').value,m.querySelector('#rm').value),'Đã ghi nhận thu tiền')})}

/* ---------- Sự kiện ---------- */
var mainEl=$('#main');
mainEl.addEventListener('click',function(e){
 var g=e.target.closest('[data-go]');if(g)return go(g.dataset.go);
 var f=e.target.closest('[data-f]');if(f){F[tab]=f.dataset.f;return render()}
 var ed=e.target.closest('[data-edit]');if(ed){editing=Object.assign({},D.prods.filter(function(p){return p.id===ed.dataset.edit})[0]);return render()}
 var b=e.target.closest('[data-a]');if(!b)return;var a=b.dataset.a,c=b.dataset.c,kind=tab==='custom'?'custom':'orders',o=c&&find(kind,c);
 if(a==='addmat'||a==='addcolor'){var box=document.getElementById(a==='addmat'?'materials-list':'colors-list');box.insertAdjacentHTML('beforeend','<div class="option-row"><input data-opt-name placeholder="Tên lựa chọn"><input data-opt-price type="number" min="0" step="1000" placeholder="Phụ thu (₫)" value="0"><button type="button" class="sm" data-a="rmrow">Bỏ</button></div>');return} if(a==='addgroup'){document.getElementById('custom-list').insertAdjacentHTML('beforeend','<div class="custom-group card"><label>Tên phần tùy chọn</label><input data-group-name placeholder="Ví dụ: Lót túi"><label>Các lựa chọn (mỗi dòng: Tên | Phụ thu)</label><textarea data-group-choices rows="3" placeholder="Không | 0&#10;Có | 20000"></textarea><button type="button" class="sm" data-a="rmgroup">Xóa mục này</button></div>');return} if(a==='rmrow'){b.closest('.option-row').remove();return} if(a==='rmgroup'){b.closest('.custom-group').remove();return}
 if(a==='retry')return go(tab);
 if(a==='delp'){var id=b.dataset.id;if(confirm('Ẩn sản phẩm '+id+' khỏi cửa hàng? Lịch sử đơn hàng vẫn được giữ.'))return run(call('adminDeleteProduct',id),'Đã ẩn sản phẩm');}
 if(a==='addp'){editing={id:'',name:'',cat:'',color:'',hex:'#5B3A24',price:0,note:'',img:'',stock:'',active:true,materials:[],colors:[],customOptions:[],preorder:false,leadDays:0};return render()}
 if(a==='cx'){editing=null;return render()}
 if(a==='dep'&&o)return depModal(o);
 if(a==='rec'&&o)return recModal(o);
 if(a==='qo'&&o){b.disabled=true;return run(call('adminQuoteOrder',c,$('#q-'+c).value),'Đã báo giá đơn').then(function(){},function(){})}
 if(a==='qc'&&o){b.disabled=true;return run(call('adminQuoteCustom',c,$('#q-'+c).value,$('#d-'+c).value,''),'Đã gửi báo giá')}
 if(a==='tok'||a==='tno'){b.disabled=true;var t=b.dataset.t;return run(call('adminConfirmTicket',t,a==='tok',a==='tok'?$('#a-'+t).value:''),a==='tok'?'Đã xác nhận cọc':'Đã từ chối ticket')}
});
mainEl.addEventListener('change',function(e){var s=e.target;
 if(s.dataset.st){s.disabled=true;var isC=s.dataset.k==='custom',o=find(isC?'custom':'orders',s.dataset.st);
  return run(isC?call('adminQuoteCustom',s.dataset.st,o.quote,o.days,s.value):call('adminSetStatus',s.dataset.st,s.value),'Đã cập nhật')}
 if(s.dataset.pay){s.disabled=true;run(call('adminSetPay',s.dataset.pay,s.value),'Đã cập nhật thanh toán')}});
mainEl.addEventListener('submit',function(e){e.preventDefault();var id=e.target.id,btn=e.target.querySelector('[type=submit]');btn.disabled=true;
 if(id==='pf'){
  try {
   function parseOptionPrice(value,label){var raw=String(value==null?'':value).trim(),n=raw===''?0:Number(raw);if(!isFinite(n)||n<0)throw new Error(label+' phải là số không âm.');return Math.round(n)}
   function readRows(listId){return Array.from(document.querySelectorAll('#'+listId+'-list .option-row')).map(function(r){return {name:r.querySelector('[data-opt-name]').value.trim(),price:parseOptionPrice(r.querySelector('[data-opt-price]').value,'Phụ thu')}}).filter(function(x){return x.name})}
   function readGroups(){return Array.from(document.querySelectorAll('#custom-list .custom-group')).map(function(g){var choices=(g.querySelector('[data-group-choices]').value||'').split(/\n/).map(function(line){var a=line.split('|'),name=(a[0]||'').trim();if(!name)return null;return {name:name,price:parseOptionPrice(a.slice(1).join('|'),'Phụ thu của '+name)}}).filter(Boolean);return {name:g.querySelector('[data-group-name]').value.trim(),choices:choices}}).filter(function(x){return x.name&&x.choices.length})}
   var p={id:editing.id,name:$('#n').value.trim(),cat:$('#c').value,color:$('#co').value,hex:$('#h').value,price:$('#pr').value,stock:$('#s').value,img:$('#im').value,note:$('#no').value,active:$('#ac').checked,
    materials:readRows('materials'),colors:readRows('colors'),customOptions:readGroups(),preorder:$('#preorder').checked,leadDays:$('#leadDays').value},gr=$('#gr').value;
   if(!p.name||p.name.length<2)throw new Error('Tên sản phẩm cần ít nhất 2 ký tự.');
   if(!isFinite(Number(p.price))||Number(p.price)<0)throw new Error('Giá bán phải là số không âm.');
   call('adminSaveProduct',p).then(function(r){
    if(!r||!r.ok||!r.id)throw new Error('Máy chủ chưa xác nhận lưu sản phẩm.');
    return call('adminSetGroup',r.id,gr).then(function(){return call('adminListProducts')}).then(function(list){
     var saved=(list||[]).filter(function(x){return String(x.id)===String(r.id)})[0];
     if(!saved)throw new Error('Đã gửi lưu nhưng không đọc lại được sản phẩm. Hãy tải lại trang quản trị.');
     if(Number(saved.price)!==Math.round(Number(p.price)))throw new Error('Giá đọc lại không khớp. Hãy kiểm tra cột price trong sheet Products.');
     if(JSON.stringify(saved.materials||[])!==JSON.stringify(p.materials)||JSON.stringify(saved.colors||[])!==JSON.stringify(p.colors)||JSON.stringify(saved.customOptions||[])!==JSON.stringify(p.customOptions))throw new Error('Lựa chọn sợi/tùy chọn đọc lại không khớp dữ liệu vừa lưu.');
     return saved;
    });
   }).then(function(){toast('Đã lưu và kiểm tra lại giá + lựa chọn sợi');editing=null;return go('prods',true)}).catch(function(x){btn.disabled=false;toast(msg(x))});
  }catch(x){btn.disabled=false;toast(msg(x))}
 }
 if(id==='cf'){var v={};['depositPercent','bankName','bankAccount','bankHolder','payNote','quoteNote','allowPreorder','storeNotice'].forEach(function(k){v[k]=$('#f-'+k).value});
  call('adminSetConfig',v).then(function(){toast('Đã lưu cài đặt');return go('cfg',true)}).catch(function(x){btn.disabled=false;toast(msg(x))})}});
