// 外掛面板自由拖曳移動（可拖到畫面任何位置，並記憶座標）
    var POS_K = 'l_survivor_ui_pos_v1';
    try {
      var savedPos = JSON.parse(localStorage.getItem(POS_K) || 'null');
      if (savedPos && typeof savedPos.left === 'number' && typeof savedPos.top === 'number') {
        var maxL = Math.max(0, (window.innerWidth || 1280) - 80);
        var maxT = Math.max(0, (window.innerHeight || 720) - 40);
        ui.style.left = Math.min(maxL, Math.max(0, savedPos.left)) + 'px';
        ui.style.top = Math.min(maxT, Math.max(0, savedPos.top)) + 'px';
        ui.style.right = 'auto';
      }
    } catch (_) {}

    (function enableUiDrag() {
      var dragBar = d.getElementById('m-hdr');
      if (!dragBar) return;
      dragBar.style.cursor = 'move';

      var dragging = false;
      var offsetX = 0;
      var offsetY = 0;

      dragBar.addEventListener('mousedown', function (ev) {
        if (ev.button !== 0) return;
        var tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
        if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT' || tag === 'SPAN') return;

        var rect = ui.getBoundingClientRect();
        dragging = true;
        offsetX = ev.clientX - rect.left;
        offsetY = ev.clientY - rect.top;
        ui.style.left = rect.left + 'px';
        ui.style.top = rect.top + 'px';
        ui.style.right = 'auto';
        ev.preventDefault();
      });

      window.addEventListener('mousemove', function (ev) {
        if (!dragging) return;
        var vw = window.innerWidth || 1280;
        var vh = window.innerHeight || 720;
        var w = ui.offsetWidth || 304;
        var h = ui.offsetHeight || 120;
        var nextLeft = Math.min(Math.max(0, vw - Math.min(w, 80)), Math.max(0, ev.clientX - offsetX));
        var nextTop = Math.min(Math.max(0, vh - 32), Math.max(0, ev.clientY - offsetY));
        ui.style.left = nextLeft + 'px';
        ui.style.top = nextTop + 'px';
        ui.style.right = 'auto';
      });

      window.addEventListener('mouseup', function () {
        if (!dragging) return;
        dragging = false;
        try {
          var rect = ui.getBoundingClientRect();
          localStorage.setItem(POS_K, JSON.stringify({
            left: Math.round(rect.left),
            top: Math.round(rect.top)
          }));
        } catch (_) {}
      });
    })();
