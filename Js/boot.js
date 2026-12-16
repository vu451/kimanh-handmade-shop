document.documentElement.className+=" js";
/* ảnh lỗi -> thay bằng hình túi vẽ sẵn (bag() định nghĩa ở script cuối trang) */
window.imgFail=function(i){i.onerror=null;if(i.dataset.fb==="hide"){i.style.display="none";return}if(window.bag)i.outerHTML=bag(i.dataset.c||"#274B94");else i.style.visibility="hidden"};

document.addEventListener("error",function(e){var t=e.target;if(t&&t.tagName==="IMG"&&(t.dataset.c||t.dataset.fb))window.imgFail(t)},true);
