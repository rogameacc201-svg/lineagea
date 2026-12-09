(function () {
  function runMacroTool() {
    var d = document;
    var id = 'macro-recorder-ui';
    var old = d.getElementById(id);
    if (old) old.remove();

    var SK = 'l_survivor_web_macros_v1';
    var CK = 'l_survivor_banner_cal_v3';
    var NM_K = 'l_survivor_fav_skill_list_v2';
    var AB_K = 'l_survivor_auto_battle_cfg_v2';
    var ACCT_K = 'l_survivor_saved_login_v1';
    var NPC_CAL_K = 'l_survivor_npc_cal_v1';
    var MAP_CAL_K = 'l_survivor_map_cal_v1';
    var POS_K = 'l_survivor_ui_pos_v1';
    var FT = 600;
    var MIN_RATE = 1;
    var MAX_RATE = 10;

    var MK = [
      { k: 'w', c: 'KeyW', kc: 87 },
      { k: 'a', c: 'KeyA', kc: 65 },
      { k: 's', c: 'KeyS', kc: 83 },
      { k: 'd', c: 'KeyD', kc: 68 },
      { k: 'ArrowUp', c: 'ArrowUp', kc: 38 },
      { k: 'ArrowDown', c: 'ArrowDown', kc: 40 },
      { k: 'ArrowLeft', c: 'ArrowLeft', kc: 37 },
      { k: 'ArrowRight', c: 'ArrowRight', kc: 39 }
    ];
    var ANGLES = [0, 90, 180, 270];

    var mode = 'record', col = false, rec = false, movePlay = false, ePlay = false;
    var pScr = false, pSkl = false;
    var rid = 0, ev = [], st = 0, pt = [], rt = [], ld = 0;
    var angIdx = 0, ss = 0, spT = null, held = new Set(), skT = null;
    var eTimer = null, eUpTimer = null;
    var lat = performance.now(), lcs = '', raf = null;
    var bannerActive = false, bannerCooldownUntil = 0, calMode = false;
    var settleConfirmCount = 0;
    var selectedSkillOrder = [];
    var lastSkillPick = 0, skillCycleIdx = 0;
    var upgradeSeenAt = 0, skillPickBusy = false;
    var pendingSkillConfirm = null;
    var battleAutoTriggered = false;
    var battleDetectStreak = 0;
    var villageConfirmStreak = 0;
    var skillMonitorInterval = null;
    var bannerMonitorInterval = null;

    var skillEntries = [];

    var npcCalMode = false;
    var mapCalStep = 0;
    var mapCalTemp = [];
    var autoEnterStage = 'idle';
    var autoEnterStepAt = 0;
    var autoEnterWalkTimer = null;
    var autoEnterSpaceTimer = null;
    var mapCardClickedAt = 0;
    var wasModalOpen = false;
    var modalOpenedAt = 0;
    var battleGraceUntil = 0;
    var modalClosedAt = 0;

    var autoLoginFilledToken = '';
    var autoLoginBusy = false;

    function clampRate(v) {
      var n = parseInt(v, 10);
      if (isNaN(n)) return 1;
      if (n < MIN_RATE) return MIN_RATE;
      if (n > MAX_RATE) return MAX_RATE;
      return n;
    }

    function loadNpcCal() {
      try { return JSON.parse(localStorage.getItem(NPC_CAL_K) || 'null'); } catch (_) { return null; }
    }
    function saveNpcCal(c) {
      try { localStorage.setItem(NPC_CAL_K, JSON.stringify(c)); } catch (_) {}
    }
    function loadMapCal() {
      try { return JSON.parse(localStorage.getItem(MAP_CAL_K) || 'null'); } catch (_) { return null; }
    }
    function saveMapCal(arr) {
      try { localStorage.setItem(MAP_CAL_K, JSON.stringify(arr)); } catch (_) {}
    }

    function loadAutoBattleCfg() {
      try {
        var raw = JSON.parse(localStorage.getItem(AB_K) || 'null');
        if (raw && typeof raw === 'object') {
          return {
            enabled: !!raw.enabled,
            autoNpc: raw.autoNpc !== undefined ? !!raw.autoNpc : true,
            difficulty: raw.difficulty || '普通',
            mobRateNum: clampRate(raw.mobRateNum !== undefined ? raw.mobRateNum : raw.mobRate),
            opt10k: !!raw.opt10k,
            opt100k: !!raw.opt100k,
            mapName: raw.mapName || '說話之島',
            spiralMove: raw.spiralMove !== undefined ? !!raw.spiralMove : true,
            spiralSec: (function (v) {
              var n = parseFloat(v);
              return [0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2].indexOf(n) !== -1 ? n : 1;
            })(raw.spiralSec),
            pressE: raw.pressE !== undefined ? !!raw.pressE : true
          };
        }
      } catch (_) {}
      return {
        enabled: false,
        autoNpc: true,
        difficulty: '普通',
        mobRateNum: 1,
        opt10k: false,
        opt100k: false,
        mapName: '說話之島',
        spiralMove: true,
        spiralSec: 1,
        pressE: true
      };
    }
    function saveAutoBattleCfg(cfg) {
      try { localStorage.setItem(AB_K, JSON.stringify(cfg)); } catch (_) {}
    }

    function loadSavedLogin() {
      try {
        var raw = JSON.parse(localStorage.getItem(ACCT_K) || 'null');
        if (raw && typeof raw === 'object') {
          return {
            enabled: raw.enabled !== undefined ? !!raw.enabled : true,
            username: typeof raw.username === 'string' ? raw.username : '',
            password: typeof raw.password === 'string' ? raw.password : '',
            passRx: typeof raw.passRx === 'number' ? raw.passRx : 0.56,
            passRy: typeof raw.passRy === 'number' ? raw.passRy : 0.37
          };
        }
      } catch (_) {}
      return {
        enabled: true,
        username: '',
        password: '',
        passRx: 0.56,
        passRy: 0.37
      };
    }
    function saveLoginCfg(cfg) {
      try { localStorage.setItem(ACCT_K, JSON.stringify(cfg)); } catch (_) {}
    }

    function loadM() {
      try { return JSON.parse(localStorage.getItem(SK) || '{}'); } catch (_) { return {}; }
    }
    function saveM(m) {
      try { localStorage.setItem(SK, JSON.stringify(m)); } catch (_) {}
    }
    function loadCal() {
      try { return JSON.parse(localStorage.getItem(CK) || 'null'); } catch (_) { return null; }
    }
    function saveCal(c) {
      try { localStorage.setItem(CK, JSON.stringify(c)); } catch (_) {}
    }
    function loadSkillEntries() {
      try {
        var raw = JSON.parse(localStorage.getItem(NM_K) || 'null');
        if (Array.isArray(raw) && raw.length) {
          return raw.map(function (item, idx) {
            return {
              id: item.id || ('sk_' + Date.now() + '_' + idx),
              name: typeof item.name === 'string' ? item.name : '',
              checked: !!item.checked
            };
          });
        }
      } catch (_) {}
      return [
        { id: 'sk_init_1', name: '', checked: false },
        { id: 'sk_init_2', name: '', checked: false },
        { id: 'sk_init_3', name: '', checked: false }
      ];
    }
    function saveSkillEntries() {
      try { localStorage.setItem(NM_K, JSON.stringify(skillEntries)); } catch (_) {}
    }

    var ui = d.createElement('div');
    ui.id = id;
    ui.style.cssText = 'position:fixed;top:12px;right:12px;z-index:2147483647;background:rgba(20,20,25,.95);color:#fff;padding:10px 12px;border-radius:8px;font-family:sans-serif;font-size:12px;box-shadow:0 4px 12px rgba(0,0,0,.45);border:1px solid #444;user-select:none;width:304px;max-width:92vw;max-height:88vh;overflow-y:auto;overflow-x:hidden;';
    ui.innerHTML =
      '<div id="m-hdr" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:6px;cursor:move;">' +
        '<span id="m-title" style="font-weight:bold;color:#4ade80;cursor:move;">鍵盤錄製 / 畫圈 v16</span>' +
        '<div style="display:flex;align-items:center;gap:4px;">' +
          '<span style="font-size:11px;background:#374151;padding:2px 5px;border-radius:4px;color:#fbbf24;">F2:移動</span>' +
          '<span style="font-size:11px;background:#374151;padding:2px 5px;border-radius:4px;color:#38bdf8;">F3:E鍵</span>' +
          '<button id="b-col" style="padding:2px 7px;cursor:pointer;background:#4b5563;color:#fff;border:none;border-radius:4px;font-size:11px;">收合</button>' +
        '</div>' +
      '</div>' +
      '<div id="m-bdy">' +
        '<div style="background:#111827;border:1px solid #10b981;border-radius:6px;padding:8px;margin-bottom:8px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
            '<span style="font-weight:bold;color:#34d399;font-size:12px;">登入畫面自動填帳密</span>' +
            '<span id="lg-st" style="font-size:11px;color:#9ca3af;">待命</span>' +
          '</div>' +
          '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:11px;color:#e2e8f0;margin-bottom:6px;">' +
            '<input id="c-lg-en" type="checkbox"><span>開好登入畫面自動填入</span>' +
          '</label>' +
          '<div style="display:flex;flex-direction:column;gap:4px;margin-bottom:6px;">' +
            '<input id="i-lg-user" type="text" placeholder="遊戲帳號" style="padding:4px 6px;border-radius:4px;border:1px solid #4b5563;background:#1f2937;color:#fff;font-size:11px;">' +
            '<input id="i-lg-pass" type="password" placeholder="遊戲密碼（存於本機）" style="padding:4px 6px;border-radius:4px;border:1px solid #4b5563;background:#1f2937;color:#fff;font-size:11px;">' +
          '</div>' +
          '<div style="display:flex;gap:4px;">' +
            '<button id="b-lg-save" type="button" style="flex:1;padding:4px 6px;cursor:pointer;background:#059669;color:#fff;border:none;border-radius:4px;font-size:11px;font-weight:bold;">儲存帳密</button>' +
            '<button id="b-lg-now" type="button" style="flex:1;padding:4px 6px;cursor:pointer;background:#2563eb;color:#fff;border:none;border-radius:4px;font-size:11px;">立即填入</button>' +
          '</div>' +
        '</div>' +
        '<div style="background:#111827;border:1px solid #f59e0b;border-radius:6px;padding:8px;margin-bottom:8px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:4px;">' +
            '<span style="font-weight:bold;color:#fbbf24;font-size:12px;">1. 村莊自動出戰（傳送師→選圖→出發）</span>' +
            '<div style="display:flex;gap:4px;">' +
              '<button id="b-ab-go" type="button" style="padding:2px 7px;cursor:pointer;background:#059669;color:#fff;border:none;border-radius:4px;font-size:11px;font-weight:bold;">立即出戰</button>' +
              '<button id="b-ab-rst" type="button" style="padding:2px 6px;cursor:pointer;background:#475569;color:#fff;border:none;border-radius:4px;font-size:11px;">重設</button>' +
            '</div>' +
          '</div>' +
          '<div style="margin-bottom:6px;">' +
            '<label style="display:flex;align-items:center;gap:6px;background:#1f2937;border:1px solid #4b5563;border-radius:4px;padding:5px 8px;cursor:pointer;font-size:12px;color:#fef3c7;font-weight:bold;">' +
              '<input id="c-ab-en" type="checkbox">' +
              '<span>啟用村莊自動找「戰局傳送師」出戰</span>' +
            '</label>' +
          '</div>' +
          '<div style="background:#1f2937;border:1px solid #374151;border-radius:4px;padding:6px 8px;margin-bottom:6px;display:flex;flex-direction:column;gap:6px;">' +
            '<input id="c-ab-npc" type="checkbox" checked style="display:none;">' +
            '<div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">' +
              '<div style="display:flex;flex-direction:column;gap:2px;">' +
                '<span style="font-size:10px;color:#9ca3af;">難易度</span>' +
                '<select id="s-ab-diff" style="padding:3px 5px;background:#111827;color:#fff;border:1px solid #4b5563;border-radius:4px;font-size:11px;">' +
                  '<option value="普通">普通</option>' +
                  '<option value="噩夢">噩夢</option>' +
                  '<option value="地獄">地獄</option>' +
                '</select>' +
              '</div>' +
              '<div style="display:flex;flex-direction:column;gap:2px;">' +
                '<span style="font-size:10px;color:#9ca3af;">出發地圖（找推薦等級）</span>' +
                '<select id="s-ab-map" style="padding:3px 5px;background:#111827;color:#4ade80;border:1px solid #4b5563;border-radius:4px;font-size:11px;font-weight:bold;">' +
                  '<option value="說話之島">說話之島 (Lv9)</option>' +
                  '<option value="妖精森林">妖精森林 (Lv14)</option>' +
                  '<option value="古魯丁">古魯丁 (Lv17)</option>' +
                  '<option value="奇岩">奇岩 (Lv19)</option>' +
                  '<option value="沙漠">沙漠 (Lv22)</option>' +
                  '<option value="龍之谷地監">龍之谷地監 (Lv24)</option>' +
                  '<option value="龍之谷">龍之谷 (Lv32)</option>' +
                  '<option value="海音">海音 (Lv40)</option>' +
                '</select>' +
              '</div>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:4px;">' +
              '<span style="font-size:10px;color:#9ca3af;">怪物倍率（1~10 倍，可 +/- 或點 1 / 5 / 10）</span>' +
              '<div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">' +
                '<button id="b-rate-dec" type="button" style="width:24px;height:24px;cursor:pointer;background:#374151;color:#fff;border:1px solid #6b7280;border-radius:4px;font-size:13px;font-weight:bold;line-height:1;">-</button>' +
                '<span id="v-rate-val" style="min-width:44px;text-align:center;padding:2px 5px;background:#111827;color:#fbbf24;border:1px solid #4b5563;border-radius:4px;font-size:11px;font-weight:bold;">1倍</span>' +
                '<button id="b-rate-inc" type="button" style="width:24px;height:24px;cursor:pointer;background:#374151;color:#fff;border:1px solid #6b7280;border-radius:4px;font-size:13px;font-weight:bold;line-height:1;">+</button>' +
                '<span style="color:#6b7280;font-size:11px;">|</span>' +
                '<button id="b-rate-1" type="button" data-rate="1" class="q-rate-btn" style="padding:2px 6px;height:24px;cursor:pointer;background:#1e3a8a;color:#fff;border:1px solid #3b82f6;border-radius:4px;font-size:11px;font-weight:bold;">1</button>' +
                '<button id="b-rate-5" type="button" data-rate="5" class="q-rate-btn" style="padding:2px 6px;height:24px;cursor:pointer;background:#1e3a8a;color:#fff;border:1px solid #3b82f6;border-radius:4px;font-size:11px;font-weight:bold;">5</button>' +
                '<button id="b-rate-10" type="button" data-rate="10" class="q-rate-btn" style="padding:2px 6px;height:24px;cursor:pointer;background:#1e3a8a;color:#fff;border:1px solid #3b82f6;border-radius:4px;font-size:11px;font-weight:bold;">10</button>' +
              '</div>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:4px;border-top:1px dashed #374151;padding-top:4px;">' +
              '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:11px;color:#fcd34d;">' +
                '<input id="c-ab-10k" type="checkbox">' +
                '<span>勾選「1萬 Lv.2開局」（點到勾為止）</span>' +
              '</label>' +
              '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:11px;color:#93c5fd;">' +
                '<input id="c-ab-100k" type="checkbox">' +
                '<span>勾選「10萬 亞丁庇佑」（點到勾為止）</span>' +
              '</label>' +
            '</div>' +
            '<div style="display:flex;gap:4px;align-items:center;margin-top:2px;">' +
              '<button id="b-npc-cal" type="button" style="flex:1;padding:3px 6px;cursor:pointer;background:#4f46e5;color:#fff;border:none;border-radius:4px;font-size:11px;">1.校準NPC位置</button>' +
              '<button id="b-map-cal" type="button" style="flex:1;padding:3px 6px;cursor:pointer;background:#7c3aed;color:#fff;border:none;border-radius:4px;font-size:11px;">2.校準選圖3點</button>' +
              '<button id="b-npc-clr" type="button" style="padding:3px 6px;cursor:pointer;background:#475569;color:#fff;border:none;border-radius:4px;font-size:11px;">清座標</button>' +
            '</div>' +
          '</div>' +
          '<div id="ab-st" style="font-size:11px;color:#9ca3af;">村莊出戰：待命中</div>' +
        '</div>' +
        '<div style="background:#111827;border:1px solid #38bdf8;border-radius:6px;padding:8px;margin-bottom:8px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
            '<span style="font-weight:bold;color:#38bdf8;font-size:12px;">2. 點完「出發」2 秒後自動開啟秒數與畫圈</span>' +
            '<span id="btl-st" style="font-size:11px;color:#9ca3af;">待命</span>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:5px;">' +
            '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;background:#1f2937;border:1px solid #374151;border-radius:4px;padding:4px 8px;">' +
              '<label style="display:flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;color:#e2e8f0;">' +
                '<input id="c-ab-spr" type="checkbox">' +
                '<span>自動選秒數並向外畫圈移動</span>' +
              '</label>' +
              '<select id="s-ab-sec" style="padding:2px 5px;background:#111827;color:#38bdf8;border:1px solid #4b5563;border-radius:4px;font-size:12px;font-weight:bold;">' +
                '<option value="0.2">0.2秒</option>' +
                '<option value="0.4">0.4秒</option>' +
                '<option value="0.6">0.6秒</option>' +
                '<option value="0.8">0.8秒</option>' +
                '<option value="1" selected>1秒</option>' +
                '<option value="1.2">1.2秒</option>' +
                '<option value="1.4">1.4秒</option>' +
                '<option value="1.6">1.6秒</option>' +
                '<option value="1.8">1.8秒</option>' +
                '<option value="2">2秒</option>' +
              '</select>' +
            '</div>' +
            '<label style="display:flex;align-items:center;gap:6px;background:#1f2937;border:1px solid #374151;border-radius:4px;padding:4px 8px;cursor:pointer;font-size:12px;color:#e2e8f0;">' +
              '<input id="c-ab-e" type="checkbox">' +
              '<span>自動開始按 E（每秒 1 次）</span>' +
            '</label>' +
          '</div>' +
        '</div>' +
        '<div style="background:#111827;border:1px solid #374151;border-radius:6px;padding:8px;margin-bottom:8px;">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">' +
            '<span style="font-weight:bold;color:#38bdf8;font-size:12px;">獨立 E 鍵控制（每秒按 1 次）</span>' +
            '<span id="e-st" style="font-size:11px;color:#9ca3af;">已停止</span>' +
          '</div>' +
          '<div style="display:flex;gap:6px;">' +
            '<button id="b-e-ply" style="flex:1;padding:5px 8px;cursor:pointer;background:#059669;color:#fff;border:none;border-radius:4px;font-size:12px;font-weight:bold;">開始按 E</button>' +
            '<button id="b-e-stp" style="flex:1;padding:5px 8px;cursor:pointer;background:#6b7280;color:#fff;border:none;border-radius:4px;font-size:12px;" disabled>停止按 E</button>' +
          '</div>' +
        '</div>' +
        '<div style="background:#111827;border:1px solid #374151;border-radius:6px;padding:8px;margin-bottom:8px;">' +
          '<div style="font-weight:bold;color:#4ade80;font-size:12px;margin-bottom:4px;">獨立移動控制</div>' +
          '<div id="m-st" style="margin-bottom:8px;color:#d1d5db;font-size:12px;">移動狀態：待機 (0 動作)</div>' +
          '<div style="display:flex;gap:6px;margin-bottom:8px;">' +
            '<button id="m-rec" style="flex:1;padding:4px;cursor:pointer;background:#2563eb;color:#fff;border:none;border-radius:4px;font-size:12px;">錄製腳本</button>' +
            '<button id="m-spr" style="flex:1;padding:4px;cursor:pointer;background:#374151;color:#fff;border:none;border-radius:4px;font-size:12px;">向外畫圈</button>' +
          '</div>' +
          '<div id="sp-pnl" style="display:none;background:#1f2937;border:1px solid #374151;border-radius:6px;padding:8px;margin-bottom:8px;font-size:12px;">' +
            '<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span>每角度按壓秒數(0.2~2秒)：</span><span id="sp-rl" style="color:#38bdf8;">1 秒</span></div>' +
            '<input id="sp-rng" type="range" min="0.2" max="2" step="0.2" value="1" style="width:100%;cursor:pointer;margin-bottom:6px;">' +
            '<div style="display:flex;gap:8px;align-items:center;"><span>方向鍵：</span><select id="sp-ks" style="flex:1;padding:3px 6px;background:#111827;color:#fff;border:1px solid #4b5563;border-radius:4px;font-size:12px;"><option value="wasd">WASD</option><option value="arrows">上下左右</option></select></div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;margin-bottom:6px;">' +
            '<button id="b-rec" style="flex:1;padding:5px 8px;cursor:pointer;background:#ef4444;color:#fff;border:none;border-radius:4px;">錄製</button>' +
            '<button id="b-ply" style="flex:1;padding:5px 8px;cursor:pointer;background:#3b82f6;color:#fff;border:none;border-radius:4px;" disabled>播放移動</button>' +
            '<button id="b-stp" style="flex:1;padding:5px 8px;cursor:pointer;background:#6b7280;color:#fff;border:none;border-radius:4px;" disabled>停止移動</button>' +
          '</div>' +
          '<div><button id="b-rst" style="width:100%;padding:5px 8px;cursor:pointer;background:#d97706;color:#fff;border:none;border-radius:4px;font-size:12px;">重置方向鍵</button></div>' +
        '</div>' +
        '<div style="background:#111827;border:1px solid #374151;border-radius:6px;padding:8px;margin-bottom:8px;">' +
          '<div style="font-weight:bold;color:#c084fc;font-size:12px;margin-bottom:6px;">看到「請選擇一項強化」才找技能點</div>' +
          '<div style="margin-bottom:8px;">' +
            '<label style="display:flex;align-items:center;gap:6px;background:#1f2937;border:1px solid #374151;border-radius:4px;padding:6px 8px;cursor:pointer;font-size:12px;color:#f3e8ff;">' +
              '<input id="c-auto-sk" type="checkbox" checked>' +
              '<span>啟用自動選卡（找不到指定技能時隨機點 1~4 號，不選第 5 個）</span>' +
            '</label>' +
          '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-bottom:8px;">' +
            '<label style="display:flex;align-items:center;justify-content:center;gap:3px;background:#1f2937;border:1px solid #374151;border-radius:4px;padding:5px 2px;cursor:pointer;font-size:12px;"><input class="sk-pick" type="checkbox" value="1"><span>1</span></label>' +
            '<label style="display:flex;align-items:center;justify-content:center;gap:3px;background:#1f2937;border:1px solid #374151;border-radius:4px;padding:5px 2px;cursor:pointer;font-size:12px;"><input class="sk-pick" type="checkbox" value="2"><span>2</span></label>' +
            '<label style="display:flex;align-items:center;justify-content:center;gap:3px;background:#1f2937;border:1px solid #374151;border-radius:4px;padding:5px 2px;cursor:pointer;font-size:12px;"><input class="sk-pick" type="checkbox" value="3"><span>3</span></label>' +
            '<label style="display:flex;align-items:center;justify-content:center;gap:3px;background:#1f2937;border:1px solid #374151;border-radius:4px;padding:5px 2px;cursor:pointer;font-size:12px;"><input class="sk-pick" type="checkbox" value="4"><span>4</span></label>' +
            '<label style="display:flex;align-items:center;justify-content:center;gap:3px;background:#1f2937;border:1px solid #374151;border-radius:4px;padding:5px 2px;cursor:pointer;font-size:12px;"><input class="sk-pick" type="checkbox" value="5"><span>5</span></label>' +
          '</div>' +
          '<div style="border-top:1px dashed #374151;padding-top:6px;margin-bottom:6px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;gap:4px;flex-wrap:wrap;">' +
              '<span style="font-size:11px;color:#e2e8f0;">指定技能名稱（看到強化才找）</span>' +
              '<div style="display:flex;align-items:center;gap:4px;">' +
                '<button id="b-sk-all" type="button" style="padding:2px 6px;cursor:pointer;background:#0284c7;color:#fff;border:none;border-radius:4px;font-size:11px;">全選</button>' +
                '<button id="b-sk-none" type="button" style="padding:2px 6px;cursor:pointer;background:#475569;color:#fff;border:none;border-radius:4px;font-size:11px;">取消全選</button>' +
                '<button id="b-add-sk" type="button" style="padding:2px 7px;cursor:pointer;background:#7c3aed;color:#fff;border:none;border-radius:4px;font-size:11px;font-weight:bold;">+ 新增</button>' +
              '</div>' +
            '</div>' +
            '<div id="sk-name-rows" style="display:flex;flex-direction:column;gap:4px;max-height:190px;overflow-y:auto;padding-right:2px;"></div>' +
          '</div>' +
          '<div id="sk-pick-st" style="margin-top:5px;font-size:11px;color:#9ca3af;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">等待「請選擇一項強化」出現中</div>' +
        '</div>' +
        '<div style="background:#111827;border:1px solid #374151;border-radius:6px;padding:8px;margin-bottom:8px;">' +
          '<div style="margin-bottom:6px;font-size:12px;color:#fbbf24;"><label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input id="c-clr" type="checkbox" checked><span>過關自動點「立即前往」/ 結算自動停</span></label></div>' +
          '<div style="display:flex;gap:5px;align-items:center;">' +
            '<button id="b-cal" style="flex:1;padding:4px 6px;cursor:pointer;background:#4f46e5;color:#fff;border:none;border-radius:4px;font-size:11px;">校準立即前往</button>' +
            '<button id="b-cal-clr" style="padding:4px 8px;cursor:pointer;background:#475569;color:#fff;border:none;border-radius:4px;font-size:11px;">重設</button>' +
          '</div>' +
          '<div id="cal-st" style="margin-top:4px;font-size:11px;color:#9ca3af;">偵測狀態：等待橫幅出現中</div>' +
        '</div>' +
        '<div style="margin-bottom:6px;font-size:12px;color:#cbd5e1;"><label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input id="c-scr" type="checkbox" checked><span>遊戲畫面停止時自動暫停</span></label></div>' +
        '<div style="margin-bottom:8px;font-size:12px;color:#cbd5e1;"><label style="display:flex;align-items:center;gap:6px;cursor:pointer;"><input id="c-skl" type="checkbox" checked><span>點技能/選卡暫停後接續</span></label></div>' +
        '<div id="sv-sec" style="border-top:1px solid #374151;padding-top:8px;margin-bottom:8px;">' +
          '<div style="display:flex;gap:6px;margin-bottom:6px;"><input id="m-nm" type="text" placeholder="腳本名稱" style="flex:1;padding:4px 6px;border-radius:4px;border:1px solid #555;background:#111827;color:#fff;font-size:12px;"><button id="b-sv" style="padding:4px 10px;cursor:pointer;background:#10b981;color:#fff;border:none;border-radius:4px;font-size:12px;">存檔</button></div>' +
          '<div style="display:flex;gap:6px;"><select id="m-sel" style="flex:1;padding:4px 6px;border-radius:4px;border:1px solid #555;background:#111827;color:#fff;font-size:12px;"><option value="">-- 已存腳本 --</option></select><button id="b-ld" style="padding:4px 8px;cursor:pointer;background:#8b5cf6;color:#fff;border:none;border-radius:4px;font-size:12px;">讀取</button><button id="b-dl" style="padding:4px 8px;cursor:pointer;background:#991b1b;color:#fff;border:none;border-radius:4px;font-size:12px;">刪除</button></div>' +
        '</div>' +
        '<div><button id="b-full-rst" style="width:100%;padding:6px 8px;cursor:pointer;background:#dc2626;color:#fff;border:none;border-radius:4px;font-size:12px;font-weight:bold;">外掛完全重置</button></div>' +
      '</div>';
    (d.body || d.documentElement).appendChild(ui);

    // 恢復並啟用外掛面板自由拖曳移動
    function applySavedUiPosition() {
      try {
        var saved = JSON.parse(localStorage.getItem(POS_K) || 'null');
        if (saved && typeof saved.left === 'number' && typeof saved.top === 'number') {
          var vw = window.innerWidth || 1280;
          var vh = window.innerHeight || 720;
          var l = Math.min(Math.max(0, vw - 90), Math.max(0, saved.left));
          var t = Math.min(Math.max(0, vh - 40), Math.max(0, saved.top));
          ui.style.left = l + 'px';
          ui.style.top = t + 'px';
          ui.style.right = 'auto';
        }
      } catch (_) {}
    }
    applySavedUiPosition();

    (function setupDrag() {
      var hdrEl = d.getElementById('m-hdr');
      if (!hdrEl) return;
      var isDragging = false;
      var dx = 0, dy = 0;

      hdrEl.addEventListener('mousedown', function (e) {
        if (e.button !== 0) return;
        if (e.target && e.target.closest && e.target.closest('button, input, select')) return;
        var rect = ui.getBoundingClientRect();
        isDragging = true;
        dx = e.clientX - rect.left;
        dy = e.clientY - rect.top;
        ui.style.left = rect.left + 'px';
        ui.style.top = rect.top + 'px';
        ui.style.right = 'auto';
        e.preventDefault();
      });

      window.addEventListener('mousemove', function (e) {
        if (!isDragging) return;
        var vw = window.innerWidth || 1280;
        var vh = window.innerHeight || 720;
        var nl = Math.min(Math.max(0, vw - 90), Math.max(0, e.clientX - dx));
        var nt = Math.min(Math.max(0, vh - 36), Math.max(0, e.clientY - dy));
        ui.style.left = nl + 'px';
        ui.style.top = nt + 'px';
        ui.style.right = 'auto';
      });

      window.addEventListener('mouseup', function () {
        if (!isDragging) return;
        isDragging = false;
        try {
          var rect = ui.getBoundingClientRect();
          localStorage.setItem(POS_K, JSON.stringify({
            left: Math.round(rect.left),
            top: Math.round(rect.top)
          }));
        } catch (_) {}
      });
    })();

    var $ = function (x) { return d.getElementById(x); };
    var hdr = $('m-hdr'), bdy = $('m-bdy'), bCol = $('b-col'), stEl = $('m-st'), eStEl = $('e-st');
    var mRec = $('m-rec'), mSpr = $('m-spr'), spPnl = $('sp-pnl'), spRng = $('sp-rng'), spRl = $('sp-rl'), spKs = $('sp-ks');
    var cClr = $('c-clr'), bCal = $('b-cal'), bCalClr = $('b-cal-clr'), calSt = $('cal-st');
    var cScr = $('c-scr'), cSkl = $('c-skl'), bEPly = $('b-e-ply'), bEStp = $('b-e-stp');
    var bRec = $('b-rec'), bPly = $('b-ply'), bStp = $('b-stp'), bRst = $('b-rst');
    var svSec = $('sv-sec'), mNm = $('m-nm'), mSel = $('m-sel'), bSv = $('b-sv'), bLd = $('b-ld'), bDl = $('b-dl');
    var skPickSt = $('sk-pick-st'), bFullRst = $('b-full-rst'), cAutoSk = $('c-auto-sk');
    var bAddSk = $('b-add-sk'), bSkAll = $('b-sk-all'), bSkNone = $('b-sk-none'), skNameRows = $('sk-name-rows');
    var cAbEn = $('c-ab-en'), cAbNpc = $('c-ab-npc'), sAbDiff = $('s-ab-diff'), sAbMap = $('s-ab-map');
    var bRateDec = $('b-rate-dec'), bRateInc = $('b-rate-inc'), vRateVal = $('v-rate-val');
    var quickRateBtns = Array.from(ui.querySelectorAll('.q-rate-btn'));
    var cAb10k = $('c-ab-10k'), cAb100k = $('c-ab-100k'), bNpcCal = $('b-npc-cal'), bMapCal = $('b-map-cal'), bNpcClr = $('b-npc-clr');
    var cAbSpr = $('c-ab-spr'), sAbSec = $('s-ab-sec'), cAbE = $('c-ab-e'), bAbRst = $('b-ab-rst'), bAbGo = $('b-ab-go'), abSt = $('ab-st'), btlSt = $('btl-st');

    var cLgEn = $('c-lg-en'), iLgUser = $('i-lg-user'), iLgPass = $('i-lg-pass');
    var bLgSave = $('b-lg-save'), bLgNow = $('b-lg-now'), lgSt = $('lg-st');

    var savedLogin = loadSavedLogin();
    cLgEn.checked = savedLogin.enabled;
    iLgUser.value = savedLogin.username;
    iLgPass.value = savedLogin.password;

    function syncLoginInputs() {
      savedLogin.enabled = !!cLgEn.checked;
      savedLogin.username = iLgUser.value;
      savedLogin.password = iLgPass.value;
      saveLoginCfg(savedLogin);
    }

    cLgEn.addEventListener('change', syncLoginInputs);
    bLgSave.addEventListener('click', function () {
      syncLoginInputs();
      autoLoginFilledToken = '';
      lgSt.textContent = '已儲存本機';
      lgSt.style.color = '#34d399';
    });

    var abCfg = loadAutoBattleCfg();
    var currentMobRate = clampRate(abCfg.mobRateNum);
    var currentDifficulty = abCfg.difficulty || '普通';

    function refreshRateButtonsUI() {
      if (vRateVal) {
        vRateVal.textContent = currentMobRate + '倍';
      }
      quickRateBtns.forEach(function (btn) {
        var r = clampRate(btn.getAttribute('data-rate'));
        var active = (r === currentMobRate);
        btn.style.background = active ? '#059669' : '#1e3a8a';
        btn.style.borderColor = active ? '#34d399' : '#3b82f6';
      });
    }

    cAbEn.checked = abCfg.enabled;
    cAbNpc.checked = abCfg.autoNpc;
    sAbDiff.value = currentDifficulty;
    sAbMap.value = abCfg.mapName;
    cAb10k.checked = abCfg.opt10k;
    cAb100k.checked = abCfg.opt100k;
    cAbSpr.checked = abCfg.spiralMove;
    sAbSec.value = String(abCfg.spiralSec);
    cAbE.checked = abCfg.pressE;
    refreshRateButtonsUI();

    function syncAbCfgFromUI() {
      currentMobRate = clampRate(currentMobRate);
      currentDifficulty = sAbDiff.value || '普通';
      abCfg = {
        enabled: !!cAbEn.checked,
        autoNpc: !!cAbNpc.checked,
        difficulty: currentDifficulty,
        mobRateNum: currentMobRate,
        opt10k: !!cAb10k.checked,
        opt100k: !!cAb100k.checked,
        mapName: sAbMap.value || '說話之島',
        spiralMove: !!cAbSpr.checked,
        spiralSec: (function (v) {
          var n = parseFloat(v);
          return [0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2].indexOf(n) !== -1 ? n : 1;
        })(sAbSec.value),
        pressE: !!cAbE.checked
      };
      saveAutoBattleCfg(abCfg);
      refreshRateButtonsUI();
      spRng.value = String(abCfg.spiralSec);
      spRl.textContent = rTxt(abCfg.spiralSec);
      updAbStatus();
    }

    function setMonsterRate(newRate) {
      currentMobRate = clampRate(newRate);
      modalRateApplied = false;
      syncAbCfgFromUI();
    }

    if (bRateDec) {
      bRateDec.addEventListener('click', function () {
        setMonsterRate(currentMobRate - 1);
      });
    }
    if (bRateInc) {
      bRateInc.addEventListener('click', function () {
        setMonsterRate(currentMobRate + 1);
      });
    }
    quickRateBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setMonsterRate(btn.getAttribute('data-rate'));
      });
    });

    function updBattleEntryStatus() {
      if (!btlSt) return;
      var hasBattleHook = !!(cAbSpr && cAbSpr.checked) || !!(cAbE && cAbE.checked);
      if (!hasBattleHook) {
        btlSt.textContent = '未勾選';
        btlSt.style.color = '#9ca3af';
      } else if (battleAutoTriggered) {
        btlSt.textContent = '已啟動 (' + sAbSec.value + '秒)';
        btlSt.style.color = '#4ade80';
      } else {
        btlSt.textContent = '偵測進戰鬥中';
        btlSt.style.color = '#38bdf8';
      }
    }

    function updAbStatus(customText, colorHex) {
      updBattleEntryStatus();
      if (customText) {
        abSt.textContent = customText;
        abSt.style.color = colorHex || '#38bdf8';
        return;
      }
      if (npcCalMode) {
        abSt.textContent = '【校準NPC】請在畫面上點一下「戰局傳送師」位置...';
        abSt.style.color = '#fbbf24';
        return;
      }
      if (mapCalStep === 1) {
        abSt.textContent = '【校準選圖 1/3】請點選視窗中的「難易度」按鈕...';
        abSt.style.color = '#fbbf24';
        return;
      }
      if (mapCalStep === 2) {
        abSt.textContent = '【校準選圖 2/3】請點選視窗中的「目標地圖」卡片...';
        abSt.style.color = '#fbbf24';
        return;
      }
      if (mapCalStep === 3) {
        abSt.textContent = '【校準選圖 3/3】請點選「出發」按鈕...';
        abSt.style.color = '#fbbf24';
        return;
      }
      var nCal = loadNpcCal();
      var mCal = loadMapCal();
      var calNote = (nCal ? ' [NPC已校]' : '') + (mCal && mCal.length >= 2 ? ' [選圖已校]' : '');
      if (!cAbEn.checked) {
        abSt.textContent = '村莊出戰：已關閉（' + currentDifficulty + ' / ' + currentMobRate + '倍）' + calNote;
        abSt.style.color = '#9ca3af';
        return;
      }
      if (battleAutoTriggered) {
        abSt.textContent = '村莊出戰：已進戰鬥 [' + sAbMap.value + ' / ' + currentDifficulty + ' / ' + currentMobRate + '倍]';
        abSt.style.color = '#4ade80';
        return;
      }
      abSt.textContent = '待命：' + sAbMap.value + '（' + currentDifficulty + ' / ' + currentMobRate + '倍）';
      abSt.style.color = '#38bdf8';
    }

    [cAbEn, cAbNpc, sAbDiff, sAbMap, cAb10k, cAb100k, cAbSpr, sAbSec, cAbE].forEach(function (el) {
      el.addEventListener('change', syncAbCfgFromUI);
    });

    bNpcCal.onclick = function () {
      npcCalMode = !npcCalMode;
      if (npcCalMode) { calMode = false; mapCalStep = 0; }
      updAbStatus();
    };
    bMapCal.onclick = function () {
      if (mapCalStep > 0) {
        mapCalStep = 0;
        mapCalTemp = [];
      } else {
        npcCalMode = false;
        calMode = false;
        mapCalStep = 1;
        mapCalTemp = [];
      }
      updAbStatus();
    };
    bNpcClr.onclick = function () {
      npcCalMode = false;
      mapCalStep = 0;
      mapCalTemp = [];
      try { localStorage.removeItem(NPC_CAL_K); localStorage.removeItem(MAP_CAL_K); } catch (_) {}
      updAbStatus('已清除 NPC 與選圖自訂座標', '#9ca3af');
    };

    function stopAutoEnterMovement() {
      if (autoEnterWalkTimer) {
        clearTimeout(autoEnterWalkTimer);
        autoEnterWalkTimer = null;
      }
      if (autoEnterSpaceTimer) {
        clearInterval(autoEnterSpaceTimer);
        autoEnterSpaceTimer = null;
      }
      sendK({ type: 'keyup', key: 'w', code: 'KeyW', keyCode: 87 });
      sendK({ type: 'keyup', key: 'a', code: 'KeyA', keyCode: 65 });
      sendK({ type: 'keyup', key: 's', code: 'KeyS', keyCode: 83 });
      sendK({ type: 'keyup', key: 'd', code: 'KeyD', keyCode: 68 });
      sendK({ type: 'keyup', key: ' ', code: 'Space', keyCode: 32 });
    }

    function resetAutoEnterState() {
      autoEnterStage = 'idle';
      autoEnterStepAt = 0;
      mapCardClickedAt = 0;
      modalClosedAt = 0;
      mapSelectSeqStep = 0;
      mapClickedAt = 0;
      modalDiffApplied = false;
      modalRateApplied = false;
      modalOpt10kApplied = false;
      modalOpt100kApplied = false;
      opt10kTries = 0;
      opt100kTries = 0;
      opt10kSnapshot = null;
      opt100kSnapshot = null;
      lastOptClickAt = 0;
      confirmModalEnteredAt = 0;
      diffAppliedAt = 0;
      rateAppliedAt = 0;
      opt10kAppliedAt = 0;
      opt100kAppliedAt = 0;
      wasModalOpen = false;
      clearDepartDelayTimer();
      resetNpcRoutine();
    }

    bAbRst.onclick = function () {
      battleAutoTriggered = false;
      battleDetectStreak = 0;
      villageConfirmStreak = 0;
      resetAutoEnterState();
      updAbStatus('狀態：已重設待命，準備重新偵測村莊/戰鬥', '#fbbf24');
    };

    bAbGo.onclick = function () {
      cAbEn.checked = true;
      cAbNpc.checked = true;
      syncAbCfgFromUI();
      battleAutoTriggered = false;
      battleDetectStreak = 0;
      villageConfirmStreak = 0;
      resetAutoEnterState();
      autoEnterStage = 'finding_npc';
      autoEnterStepAt = 0;
      if (isMapSelectModalOpen()) {
        handleMapSelectModalStep(performance.now());
      } else {
        updAbStatus('狀態 [v16]：立即啟動尋找「戰局傳送師」...', '#fbbf24');
      }
    };
    updAbStatus();

    var pickBoxes = Array.from(ui.querySelectorAll('.sk-pick'));

    function getCheckedSkillNames() {
      var list = [];
      for (var i = 0; i < skillEntries.length; i++) {
        var item = skillEntries[i];
        var nm = (item.name || '').trim();
        if (item.checked && nm) list.push(nm);
      }
      return list;
    }

    function updSkillPickUI() {
      if (!cAutoSk.checked) {
        skPickSt.textContent = '已關閉自動選卡（手動選卡）';
        skPickSt.title = '自動選卡已關閉';
        skPickSt.style.color = '#9ca3af';
        return;
      }
      var activeNames = getCheckedSkillNames();
      var parts = [];
      if (selectedSkillOrder.length) parts.push('編號:' + selectedSkillOrder.join(','));
      if (activeNames.length) {
        var preview = activeNames.slice(0, 3).join('、') + (activeNames.length > 3 ? '…' : '');
        parts.push('名稱(' + activeNames.length + '):' + preview);
      }
      if (!parts.length) {
        skPickSt.textContent = '看到強化後隨機點 1~4 號（不選第5）';
        skPickSt.title = '看到「請選擇一項強化」時，只從 1~4 號隨機點選（不選第 5 個）';
        skPickSt.style.color = '#38bdf8';
      } else {
        var fullStr = '看到「請選擇一項強化」先找：' +
          (selectedSkillOrder.length ? '編號 ' + selectedSkillOrder.join('→') + ' ' : '') +
          (activeNames.length ? '名稱(' + activeNames.length + ')：' + activeNames.join('、') : '') +
          '；找不到則隨機 1~4 號';
        skPickSt.textContent = '強化：' + parts.join(' | ') + ' (無則隨機1~4)';
        skPickSt.title = fullStr;
        skPickSt.style.color = '#c084fc';
      }
    }

    cAutoSk.addEventListener('change', function () {
      updSkillPickUI();
    });

    function renderSkillEntries() {
      skNameRows.innerHTML = '';
      skillEntries.forEach(function (entry, idx) {
        var row = d.createElement('div');
        row.style.cssText = 'display:flex;align-items:center;gap:5px;background:#1f2937;padding:3px 6px;border-radius:4px;border:1px solid #374151;';

        var chk = d.createElement('input');
        chk.type = 'checkbox';
        chk.checked = !!entry.checked;
        chk.style.cssText = 'cursor:pointer;margin:0;';
        chk.addEventListener('change', function () {
          entry.checked = chk.checked;
          saveSkillEntries();
          updSkillPickUI();
        });

        var numSpan = d.createElement('span');
        numSpan.textContent = (idx + 1) + '.';
        numSpan.style.cssText = 'font-size:11px;color:#9ca3af;min-width:16px;';

        var inp = d.createElement('input');
        inp.type = 'text';
        inp.value = entry.name || '';
        inp.placeholder = '輸入技能名稱';
        inp.style.cssText = 'flex:1;min-width:0;padding:3px 6px;border-radius:4px;border:1px solid #4b5563;background:#111827;color:#fff;font-size:11px;';
        inp.addEventListener('input', function () {
          entry.name = inp.value;
          saveSkillEntries();
          updSkillPickUI();
        });

        var delBtn = d.createElement('button');
        delBtn.type = 'button';
        delBtn.textContent = '×';
        delBtn.title = '移除此技能';
        delBtn.style.cssText = 'padding:1px 6px;cursor:pointer;background:#7f1d1d;color:#fecaca;border:none;border-radius:4px;font-size:12px;line-height:1.3;font-weight:bold;';
        delBtn.addEventListener('click', function () {
          skillEntries = skillEntries.filter(function (item) { return item.id !== entry.id; });
          saveSkillEntries();
          renderSkillEntries();
          updSkillPickUI();
        });

        row.appendChild(chk);
        row.appendChild(numSpan);
        row.appendChild(inp);
        row.appendChild(delBtn);
        skNameRows.appendChild(row);
      });
    }

    bSkAll.addEventListener('click', function () {
      skillEntries.forEach(function (entry) { entry.checked = true; });
      saveSkillEntries();
      renderSkillEntries();
      updSkillPickUI();
    });

    bSkNone.addEventListener('click', function () {
      skillEntries.forEach(function (entry) { entry.checked = false; });
      saveSkillEntries();
      renderSkillEntries();
      updSkillPickUI();
    });

    bAddSk.addEventListener('click', function () {
      skillEntries.push({
        id: 'sk_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        name: '',
        checked: false
      });
      saveSkillEntries();
      renderSkillEntries();
      updSkillPickUI();
      var allInps = skNameRows.querySelectorAll('input[type="text"]');
      if (allInps.length) {
        var lastInp = allInps[allInps.length - 1];
        lastInp.focus();
        skNameRows.scrollTop = skNameRows.scrollHeight;
      }
    });

    pickBoxes.forEach(function (box) {
      box.checked = false;
      box.addEventListener('change', function () {
        var v = box.value;
        if (box.checked) {
          if (selectedSkillOrder.indexOf(v) === -1) selectedSkillOrder.push(v);
        } else {
          selectedSkillOrder = selectedSkillOrder.filter(function (item) { return item !== v; });
        }
        skillCycleIdx = 0;
        updSkillPickUI();
      });
    });

    skillEntries = loadSkillEntries();
    renderSkillEntries();
    updSkillPickUI();

    function showClickDot(cx, cy) {
      try {
        var dot = d.createElement('div');
        dot.style.cssText = 'position:fixed;left:' + (cx - 10) + 'px;top:' + (cy - 10) + 'px;width:20px;height:20px;border:3px solid #ef4444;border-radius:50%;background:rgba(239,68,68,.35);pointer-events:none;z-index:2147483647;transition:transform .35s,opacity .35s;';
        (d.body || d.documentElement).appendChild(dot);
        setTimeout(function () { dot.style.transform = 'scale(1.6)'; dot.style.opacity = '0'; }, 20);
        setTimeout(function () { dot.remove(); }, 400);
      } catch (_) {}
    }

    function updCalText(custom) {
      if (custom) {
        calSt.textContent = custom;
        calSt.style.color = '#38bdf8';
        return;
      }
      var c = loadCal();
      if (calMode) {
        calSt.textContent = '請在橫幅出現時，點一下「[ 立即前往 ]」字樣...';
        calSt.style.color = '#fbbf24';
      } else if (c) {
        calSt.textContent = '已校準 [立即前往]：(' + Math.round(c.rx * 100) + '%, ' + Math.round(c.ry * 100) + '%)';
        calSt.style.color = '#4ade80';
      } else {
        calSt.textContent = '待機監控中（需連續 2 次確認結算）';
        calSt.style.color = '#9ca3af';
      }
    }
    updCalText();

    bCal.onclick = function () {
      calMode = !calMode;
      updCalText();
    };
    bCalClr.onclick = function () {
      calMode = false;
      try { localStorage.removeItem(CK); } catch (_) {}
      updCalText();
    };

    function setCol(c) {
      col = c;
      if (col) {
        bdy.style.display = 'none';
        hdr.style.marginBottom = '0';
        ui.style.width = 'auto';
        ui.style.padding = '7px 10px';
        ui.style.borderRadius = '8px';
        hdr.firstElementChild.style.display = 'none';
        hdr.children[1].children[0].style.display = 'none';
        hdr.children[1].children[1].style.display = 'none';
        bCol.textContent = '< 工具';
      } else {
        bdy.style.display = '';
        hdr.style.marginBottom = '8px';
        ui.style.width = '304px';
        ui.style.padding = '10px 12px';
        ui.style.borderRadius = '8px';
        hdr.firstElementChild.style.display = '';
        hdr.children[1].children[0].style.display = '';
        hdr.children[1].children[1].style.display = '';
        bCol.textContent = '收合';
      }
      applySavedUiPosition();
    }
    bCol.onclick = function (e) { e.stopPropagation(); setCol(!col); };

    function normSpiralSec(v) {
      var allowed = [0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 1.8, 2];
      var n = Math.round((parseFloat(v) || 1) * 10) / 10;
      if (allowed.indexOf(n) !== -1) return n;
      var best = 1, minDiff = 999;
      for (var i = 0; i < allowed.length; i++) {
        var diff = Math.abs(allowed[i] - n);
        if (diff < minDiff) { minDiff = diff; best = allowed[i]; }
      }
      return best;
    }
    function rTxt(v) {
      return normSpiralSec(v) + ' 秒';
    }
    spRng.oninput = function () {
      var secVal = normSpiralSec(spRng.value);
      spRng.value = String(secVal);
      spRl.textContent = rTxt(secVal);
      if (sAbSec) {
        sAbSec.value = String(secVal);
        abCfg.spiralSec = secVal;
        saveAutoBattleCfg(abCfg);
        updAbStatus();
      }
    };

    function updMode() {
      if (mode === 'record') {
        mRec.style.background = '#2563eb';
        mSpr.style.background = '#374151';
        spPnl.style.display = 'none';
        bRec.style.display = '';
        svSec.style.display = '';
        bPly.disabled = movePlay || ev.length === 0;
      } else {
        mRec.style.background = '#374151';
        mSpr.style.background = '#059669';
        spPnl.style.display = '';
        bRec.style.display = 'none';
        svSec.style.display = 'none';
        bPly.disabled = movePlay;
      }
    }
    mRec.onclick = function () { stopMove(); mode = 'record'; updMode(); stEl.textContent = '移動狀態：錄製待機 (' + ev.length + ' 動作)'; };
    mSpr.onclick = function () { stopMove(); mode = 'spiral'; updMode(); stEl.textContent = '移動狀態：畫圈待機（按 F2 開始）'; };

    function refSel(s) {
      s = s || '';
      var m = loadM();
      mSel.innerHTML = '<option value="">-- 已存腳本 --</option>';
      Object.keys(m).forEach(function (n) {
        var o = d.createElement('option');
        o.value = n;
        o.textContent = n + ' (' + m[n].length + ')';
        if (n === s) o.selected = true;
        mSel.appendChild(o);
      });
    }

    function foc() { var c = d.querySelector('canvas'); if (c && c.focus) c.focus(); }

    function samp() {
      var c = d.querySelector('canvas');
      if (!c || !c.width || !c.height) return null;
      try {
        var sc = d.createElement('canvas'); sc.width = 32; sc.height = 18;
        var ctx = sc.getContext('2d'); if (!ctx) return null;
        ctx.drawImage(c, 0, 0, 32, 18);
        var data = ctx.getImageData(0, 0, 32, 18).data, sum = 0;
        for (var i = 0; i < data.length; i += 16) sum += data[i] + data[i + 1] + data[i + 2];
        return c.width + 'x' + c.height + ':' + sum;
      } catch (_) { return null; }
    }

    function simulateRealMouseClick(el, cx, cy) {
      showClickDot(cx, cy);
      var x = Math.round(cx);
      var y = Math.round(cy);
      var sx = Math.round((window.screenX || window.screenLeft || 0) + x);
      var sy = Math.round((window.screenY || window.screenTop || 0) + y);
      var hit = null;
      try { hit = d.elementFromPoint(x, y); } catch (_) {}
      var target = hit || el || d.querySelector('canvas') || d.body;
      if (!target) return;

      try { if (typeof target.focus === 'function') target.focus({ preventScroll: true }); } catch (_) {}

      var moveOpts = {
        bubbles: true,
        cancelable: true,
        composed: true,
        view: window,
        clientX: x,
        clientY: y,
        screenX: sx,
        screenY: sy,
        button: 0,
        buttons: 0
      };
      try {
        if (typeof PointerEvent === 'function') {
          target.dispatchEvent(new PointerEvent('pointermove', Object.assign({ pointerId: 1, pointerType: 'mouse', isPrimary: true }, moveOpts)));
        }
      } catch (_) {}
      try { target.dispatchEvent(new MouseEvent('mousemove', moveOpts)); } catch (_) {}

      function fireMousePhase(phase, buttonsVal) {
        var opts = {
          bubbles: true,
          cancelable: true,
          composed: true,
          view: window,
          detail: phase === 'click' ? 1 : 0,
          clientX: x,
          clientY: y,
          screenX: sx,
          screenY: sy,
          button: 0,
          buttons: buttonsVal
        };
        if (phase === 'down') {
          try {
            if (typeof PointerEvent === 'function') {
              target.dispatchEvent(new PointerEvent('pointerdown', Object.assign({ pointerId: 1, pointerType: 'mouse', isPrimary: true, pressure: 0.5 }, opts)));
            }
          } catch (_) {}
          try { target.dispatchEvent(new MouseEvent('mousedown', opts)); } catch (_) {}
        } else if (phase === 'up') {
          try {
            if (typeof PointerEvent === 'function') {
              target.dispatchEvent(new PointerEvent('pointerup', Object.assign({ pointerId: 1, pointerType: 'mouse', isPrimary: true, pressure: 0 }, opts)));
            }
          } catch (_) {}
          try { target.dispatchEvent(new MouseEvent('mouseup', opts)); } catch (_) {}
        } else if (phase === 'click') {
          try { target.dispatchEvent(new MouseEvent('click', opts)); } catch (_) {}
          try { if (el && el !== target && typeof el.click === 'function') el.click(); } catch (_) {}
        }
      }

      fireMousePhase('down', 1);
      setTimeout(function () {
        fireMousePhase('up', 0);
        fireMousePhase('click', 0);
      }, 45);
    }

    function clickTargetAndPoint(el, cx, cy) {
      simulateRealMouseClick(el, cx, cy);
    }

    function isElementVisible(el) {
      if (!el || !el.getBoundingClientRect) return false;
      var r = el.getBoundingClientRect();
      if (r.width < 12 || r.height < 10) return false;
      if (r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) return false;
      try {
        var cs = window.getComputedStyle(el);
        if (!cs || cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
      } catch (_) {}
      return true;
    }

    function findDomByText(keywords, maxLen) {
      var limitLen = maxLen || 60;
      var all = d.querySelectorAll('button, a, span, div, p, label, li, td');
      var best = null;
      var bestLen = 9999;
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (ui.contains(el)) continue;
        if (!isElementVisible(el)) continue;
        var txt = (el.innerText || el.textContent || '').trim();
        if (!txt || txt.length > limitLen) continue;
        var matched = false;
        for (var k = 0; k < keywords.length; k++) {
          if (txt.indexOf(keywords[k]) !== -1) { matched = true; break; }
        }
        if (!matched) continue;
        if (txt.length < bestLen) {
          best = el;
          bestLen = txt.length;
        }
      }
      return best;
    }

    function sendK(e) {
      var c = d.querySelector('canvas');
      var ts = Array.from(new Set([c, d.activeElement, d, window].filter(Boolean)));
      var obj = new KeyboardEvent(e.type, {
        key: e.key,
        code: e.code,
        keyCode: e.keyCode,
        which: e.keyCode,
        charCode: e.charCode || 0,
        bubbles: true,
        cancelable: true
      });
      ts.forEach(function (t) { try { t.dispatchEvent(obj); } catch (_) {} });
    }

    function setDomInputValue(el, val) {
      if (!el || typeof val !== 'string') return;
      try { el.focus({ preventScroll: true }); } catch (_) {}
      var proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      var desc = Object.getOwnPropertyDescriptor(proto, 'value');
      if (desc && desc.set) desc.set.call(el, val);
      else el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true, cancelable: true }));
      el.dispatchEvent(new Event('change', { bubbles: true, cancelable: true }));
    }

    function typeTextToCanvas(text, doneCb) {
      var chars = Array.from(text || '');
      var idx = 0;
      function nextChar() {
        if (idx >= chars.length) {
          if (doneCb) doneCb();
          return;
        }
        var ch = chars[idx++];
        var kc = ch.charCodeAt(0);
        sendK({ type: 'keydown', key: ch, code: '', keyCode: kc });
        sendK({ type: 'keypress', key: ch, code: '', keyCode: kc, charCode: kc });
        setTimeout(function () {
          sendK({ type: 'keyup', key: ch, code: '', keyCode: kc });
          setTimeout(nextChar, 25);
        }, 20);
      }
      nextChar();
    }

    function hasLoginScreenVisible() {
      return !!findVisibleNodeByExactOrPartialText(['遊戲密碼', '變更密碼'], 20, false);
    }

    function runAutoFillLogin(forceRun) {
      if (autoLoginBusy) return;
      var cfg = loadSavedLogin();
      if (!forceRun && !cfg.enabled) return;
      if (!cfg.username && !cfg.password) {
        if (lgSt) {
          lgSt.textContent = '請先輸入帳密';
          lgSt.style.color = '#fbbf24';
        }
        return;
      }
      if (!forceRun && !hasLoginScreenVisible()) {
        autoLoginFilledToken = '';
        return;
      }

      var token = cfg.username + '|' + cfg.password;
      if (!forceRun && autoLoginFilledToken === token) return;

      autoLoginBusy = true;
      if (lgSt) {
        lgSt.textContent = '自動填入中...';
        lgSt.style.color = '#38bdf8';
      }

      var inputs = Array.from(d.querySelectorAll('input')).filter(function (el) {
        return !ui.contains(el) && isElementVisible(el) && ['hidden', 'checkbox', 'radio', 'button', 'submit'].indexOf((el.type || '').toLowerCase()) === -1;
      });

      var passInput = inputs.find(function (el) { return (el.type || '').toLowerCase() === 'password'; });
      var userInput = inputs.find(function (el) {
        if (el === passInput) return false;
        var hint = ((el.name || '') + ' ' + (el.id || '') + ' ' + (el.placeholder || '') + ' ' + (el.autocomplete || '')).toLowerCase();
        return /user|acct|account|id|login|name|帳/.test(hint);
      }) || inputs.find(function (el) { return el !== passInput; });

      if (passInput || userInput) {
        if (userInput && cfg.username) setDomInputValue(userInput, cfg.username);
        if (passInput && cfg.password) setDomInputValue(passInput, cfg.password);
        autoLoginFilledToken = token;
        autoLoginBusy = false;
        if (lgSt) {
          lgSt.textContent = '已填入欄位';
          lgSt.style.color = '#4ade80';
        }
        return;
      }

      var c = d.querySelector('canvas');
      var rect = c && c.getBoundingClientRect ? c.getBoundingClientRect() : null;
      if (c && rect && rect.width > 0 && rect.height > 0 && cfg.password) {
        var px = rect.left + rect.width * cfg.passRx;
        var py = rect.top + rect.height * cfg.passRy;
        simulateRealMouseClick(c, px, py);
        setTimeout(function () {
          typeTextToCanvas(cfg.password, function () {
            autoLoginFilledToken = token;
            autoLoginBusy = false;
            if (lgSt) {
              lgSt.textContent = '已送出密碼';
              lgSt.style.color = '#4ade80';
            }
          });
        }, 120);
      } else {
        autoLoginBusy = false;
        if (lgSt) {
          lgSt.textContent = '未找到密碼框';
          lgSt.style.color = '#fbbf24';
        }
      }
    }

    if (bLgNow) {
      bLgNow.addEventListener('click', function () {
        syncLoginInputs();
        runAutoFillLogin(true);
      });
    }

    function isInCenterSkillArea(x, y) {
      var vw = window.innerWidth || 1280;
      var vh = window.innerHeight || 720;
      var minX = vw * 0.05;
      var maxX = vw * 0.92;
      var minY = vh * 0.16;
      var maxY = vh * 0.80;
      if (x < minX || x > maxX || y < minY || y > maxY) return false;
      if (x < vw * 0.25 && y > vh * 0.72) return false;
      if (x > vw * 0.72 && y > vh * 0.72) return false;
      return true;
    }

    function getUpgradePromptEl() {
      return findDomByText(['請選擇一項強化'], 60);
    }

    function hasUpgradePromptText() {
      return !!getUpgradePromptEl();
    }

    function isSafeSkillPoint(x, y) {
      if (typeof x !== 'number' || typeof y !== 'number' || !isFinite(x) || !isFinite(y)) return false;
      if (!isInCenterSkillArea(x, y)) return false;
      if (ui && ui.getBoundingClientRect) {
        var ur = ui.getBoundingClientRect();
        if (x >= ur.left - 8 && x <= ur.right + 8 && y >= ur.top - 8 && y <= ur.bottom + 8) {
          return false;
        }
      }
      var hit = d.elementFromPoint(x, y);
      if (hit && ui.contains(hit)) return false;
      return true;
    }

    function getCardBoundsFromRect(r, promptRect) {
      if (!r || r.width < 20 || r.height < 16) return null;
      if (promptRect && Math.abs(r.top - promptRect.top) < 12 && Math.abs(r.left - promptRect.left) < 12) return null;
      var padX = Math.min(20, r.width * 0.12);
      var padY = Math.min(16, r.height * 0.12);
      var safeLeft = r.left + padX;
      var safeRight = r.right - padX;
      var safeTop = r.top + padY;
      var safeBottom = r.bottom - padY;
      if (safeRight <= safeLeft || safeBottom <= safeTop) {
        return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, rect: r };
      }
      return { cx: (safeLeft + safeRight) / 2, cy: (safeTop + safeBottom) / 2, rect: r };
    }

    function collectAllSearchableRoots() {
      var roots = [d];
      var queue = [d];
      while (queue.length) {
        var curRoot = queue.shift();
        var allEls = [];
        try {
          allEls = Array.from(curRoot.querySelectorAll('*'));
        } catch (_) {}
        for (var i = 0; i < allEls.length; i++) {
          var el = allEls[i];
          if (ui && ui.contains(el)) continue;
          if (el.shadowRoot) {
            roots.push(el.shadowRoot);
            queue.push(el.shadowRoot);
          }
          if (el.tagName === 'IFRAME') {
            try {
              var idoc = el.contentDocument || (el.contentWindow && el.contentWindow.document);
              if (idoc && roots.indexOf(idoc) === -1) {
                roots.push(idoc);
                queue.push(idoc);
              }
            } catch (_) {}
          }
        }
      }
      return roots;
    }

    function getElementOwnOrText(el) {
      if (!el) return '';
      var raw = '';
      if (typeof el.innerText === 'string' && el.innerText.trim()) {
        raw = el.innerText;
      } else if (typeof el.textContent === 'string') {
        raw = el.textContent;
      }
      return raw.replace(/\s+/g, ' ').trim();
    }

    function findClickableCardForText(el, promptRect) {
      var cur = el;
      var best = null;
      var depth = 0;
      while (cur && cur !== d.body && cur !== d.documentElement && depth < 10) {
        if (cur.getBoundingClientRect && isElementVisible(cur)) {
          var r = cur.getBoundingClientRect();
          var txt = getElementOwnOrText(cur);
          if (
            txt.indexOf('請選擇一項強化') === -1 &&
            r.width >= 45 &&
            r.width <= window.innerWidth * 0.55 &&
            r.height >= 45 &&
            r.height <= window.innerHeight * 0.75
          ) {
            if (!promptRect || r.bottom > promptRect.top + 4) {
              var pt = getCardBoundsFromRect(r, promptRect);
              if (pt && isSafeSkillPoint(pt.cx, pt.cy)) {
                best = { el: cur, cx: pt.cx, cy: pt.cy, rect: r, area: r.width * r.height };
                if (r.width >= 80 && r.width <= 450 && r.height >= 110) {
                  return best;
                }
              }
            }
          }
        }
        cur = cur.parentElement || (cur.getRootNode && cur.getRootNode().host) || null;
        depth++;
      }
      if (best) return best;

      if (el && el.getBoundingClientRect && isElementVisible(el)) {
        var er = el.getBoundingClientRect();
        var ecx = er.left + er.width / 2;
        var ecy = er.top + er.height / 2;
        if (isSafeSkillPoint(ecx, ecy)) {
          return { el: el, cx: ecx, cy: ecy, rect: er, area: er.width * er.height };
        }
      }
      return null;
    }

    function findSkillCardCandidate(targetName, promptEl) {
      var needle = (targetName || '').trim();
      if (!needle) return null;
      var needleLower = needle.toLowerCase();
      var promptRect = promptEl && promptEl.getBoundingClientRect ? promptEl.getBoundingClientRect() : null;
      var roots = collectAllSearchableRoots();
      var candidates = [];

      for (var rIdx = 0; rIdx < roots.length; rIdx++) {
        var root = roots[rIdx];
        var nodes = [];
        try {
          nodes = Array.from(root.querySelectorAll('button, a, div, span, p, h1, h2, h3, h4, strong, b, label, li, td, section, article'));
        } catch (_) {}

        for (var i = 0; i < nodes.length; i++) {
          var el = nodes[i];
          if (ui && ui.contains(el)) continue;
          if (!isElementVisible(el)) continue;
          var txt = getElementOwnOrText(el);
          if (!txt || txt.length > 260) continue;
          var matched = (txt.indexOf(needle) !== -1) || (txt.toLowerCase().indexOf(needleLower) !== -1);
          if (!matched) continue;
          if (txt.indexOf('請選擇一項強化') !== -1 && txt.length < 30) continue;

          var cardInfo = findClickableCardForText(el, promptRect);
          if (!cardInfo) continue;

          var specificityScore = txt.length * 10 + (cardInfo.area / 1000);
          candidates.push({
            el: cardInfo.el,
            cx: cardInfo.cx,
            cy: cardInfo.cy,
            txt: txt,
            score: specificityScore
          });
        }
      }

      if (!candidates.length) return null;
      candidates.sort(function (a, b) { return a.score - b.score; });
      return { el: candidates[0].el, cx: candidates[0].cx, cy: candidates[0].cy, matchedText: candidates[0].txt };
    }

    function collectVisibleSkillCards(promptEl) {
      var promptRect = promptEl && promptEl.getBoundingClientRect ? promptEl.getBoundingClientRect() : null;
      var roots = collectAllSearchableRoots();
      var rawCards = [];

      for (var rIdx = 0; rIdx < roots.length; rIdx++) {
        var root = roots[rIdx];
        var all = [];
        try {
          all = Array.from(root.querySelectorAll('button, a, div, li, section, article'));
        } catch (_) {}

        for (var i = 0; i < all.length; i++) {
          var el = all[i];
          if (ui && ui.contains(el)) continue;
          if (!isElementVisible(el)) continue;
          var txt = getElementOwnOrText(el);
          if (!txt || txt.indexOf('請選擇一項強化') !== -1) continue;

          var r = el.getBoundingClientRect();
          if (r.width < 55 || r.width > window.innerWidth * 0.42 || r.height < 60 || r.height > window.innerHeight * 0.72) continue;
          if (promptRect && r.bottom <= promptRect.top + 6) continue;

          var ptInfo = getCardBoundsFromRect(r, promptRect);
          if (!ptInfo || !isSafeSkillPoint(ptInfo.cx, ptInfo.cy)) continue;

          rawCards.push({
            el: el,
            txt: txt,
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom,
            width: r.width,
            height: r.height,
            area: r.width * r.height,
            cx: ptInfo.cx,
            cy: ptInfo.cy
          });
        }
      }

      var filtered = [];
      for (var j = 0; j < rawCards.length; j++) {
        var cur = rawCards[j];
        var containsSmallerCard = false;
        for (var k = 0; k < rawCards.length; k++) {
          if (j === k) continue;
          var other = rawCards[k];
          if (
            cur.area > other.area * 1.15 &&
            cur.left <= other.left + 8 &&
            cur.right >= other.right - 8 &&
            cur.top <= other.top + 8 &&
            cur.bottom >= other.bottom - 8
          ) {
            containsSmallerCard = true;
            break;
          }
        }
        if (!containsSmallerCard) {
          filtered.push(cur);
        }
      }

      filtered.sort(function (a, b) {
        if (Math.abs(a.top - b.top) > 40) return a.top - b.top;
        return a.left - b.left;
      });

      var uniqueCards = [];
      for (var m = 0; m < filtered.length; m++) {
        var cand = filtered[m];
        var dup = false;
        for (var n = 0; n < uniqueCards.length; n++) {
          var u = uniqueCards[n];
          if (Math.abs(u.cx - cand.cx) < 28 && Math.abs(u.cy - cand.cy) < 28) {
            dup = true;
            break;
          }
        }
        if (!dup) {
          cand.num = uniqueCards.length + 1;
          uniqueCards.push(cand);
        }
      }

      return uniqueCards.slice(0, 5);
    }

    function isAutoSkillEnabled() {
      return !!(cAutoSk && cAutoSk.checked);
    }

    function getUpgradeScreenSignature(promptEl, visibleCards) {
      var pTxt = promptEl ? getElementOwnOrText(promptEl) : '';
      var cardTexts = [];
      for (var i = 0; i < visibleCards.length; i++) {
        var vc = visibleCards[i];
        var t = vc.txt || (vc.el ? getElementOwnOrText(vc.el) : '');
        cardTexts.push(String(vc.num || (i + 1)) + ':' + Math.round(vc.cx) + ',' + Math.round(vc.cy) + ':' + t.slice(0, 40));
      }
      return pTxt + '|' + cardTexts.join('||');
    }

    function pickRandomVisibleCard(visibleCards, reasonPrefix) {
      var safeCards = (visibleCards || []).filter(function (card, idx) {
        var cardOrd = card && card.num ? card.num : (idx + 1);
        return card && cardOrd <= 4 && isSafeSkillPoint(card.cx, card.cy);
      });
      if (!safeCards.length) return false;
      var randIdx = Math.floor(Math.random() * safeCards.length);
      var targetCard = safeCards[randIdx];
      var labelNum = String(targetCard.num || (randIdx + 1));
      lastSkillPick = performance.now();
      clickTargetAndPoint(targetCard.el, targetCard.cx, targetCard.cy);
      skPickSt.textContent = (reasonPrefix ? reasonPrefix + '，' : '') +
        '隨機點選第 ' + labelNum + ' 張卡 (限1~4號)';
      skPickSt.style.color = '#38bdf8';
      return true;
    }

    function executeSkillSelection(now, forceRandom) {
      if (!isAutoSkillEnabled()) return;
      var promptEl = getUpgradePromptEl();
      if (!promptEl) {
        pendingSkillConfirm = null;
        return;
      }

      var visibleCards = collectVisibleSkillCards(promptEl).filter(function (card) {
        return card && isSafeSkillPoint(card.cx, card.cy);
      });
      var curSig = getUpgradeScreenSignature(promptEl, visibleCards);

      if (forceRandom) {
        pendingSkillConfirm = null;
        if (visibleCards.length) {
          pickRandomVisibleCard(visibleCards, '2秒內畫面未變化');
        }
        return;
      }

      var checkedNames = getCheckedSkillNames();
      var hasNumPick = selectedSkillOrder.length > 0;
      var hasNamePick = checkedNames.length > 0;

      if (hasNamePick) {
        for (var nIdx = 0; nIdx < checkedNames.length; nIdx++) {
          var targetName = checkedNames[nIdx];
          var matchedCard = null;

          for (var vIdx = 0; vIdx < visibleCards.length; vIdx++) {
            var vc = visibleCards[vIdx];
            var cardTxt = vc.txt || (vc.el ? getElementOwnOrText(vc.el) : '');
            if (cardTxt && (cardTxt.indexOf(targetName) !== -1 || cardTxt.toLowerCase().indexOf(targetName.toLowerCase()) !== -1)) {
              matchedCard = vc;
              break;
            }
          }

          if (!matchedCard) {
            var foundByText = findSkillCardCandidate(targetName, promptEl);
            if (foundByText && foundByText.el && foundByText.el !== promptEl && isSafeSkillPoint(foundByText.cx, foundByText.cy)) {
              matchedCard = { el: foundByText.el, cx: foundByText.cx, cy: foundByText.cy };
            }
          }

          if (matchedCard && matchedCard.el && matchedCard.el !== promptEl && isSafeSkillPoint(matchedCard.cx, matchedCard.cy)) {
            lastSkillPick = performance.now();
            clickTargetAndPoint(matchedCard.el, matchedCard.cx, matchedCard.cy);
            pendingSkillConfirm = {
              at: lastSkillPick,
              screenSig: curSig,
              triedName: targetName,
              triedNum: null
            };
            skPickSt.textContent = '已找到並點選「' + targetName + '」（2秒未變改隨機）';
            skPickSt.title = '已找到並點選指定技能：' + targetName;
            skPickSt.style.color = '#4ade80';
            return;
          }
        }
      }

      if (!visibleCards.length) {
        skPickSt.textContent = '畫面中間未找到有效技能卡，等待中...';
        skPickSt.style.color = '#fbbf24';
        return;
      }

      lastSkillPick = performance.now();
      var targetCard = null;
      var labelNum = '';
      var usedRandom = false;

      if (hasNumPick) {
        var rawPick = selectedSkillOrder[skillCycleIdx % selectedSkillOrder.length];
        skillCycleIdx += 1;
        var idxFrom1 = Math.max(1, Math.min(visibleCards.length, parseInt(rawPick, 10) || 1)) - 1;
        targetCard = visibleCards[idxFrom1];
        labelNum = String(targetCard.num || (idxFrom1 + 1));
      } else {
        var pool1to4 = visibleCards.filter(function (c, idx) {
          var ord = c && c.num ? c.num : (idx + 1);
          return ord <= 4;
        });
        if (!pool1to4.length) pool1to4 = visibleCards.slice(0, 4);
        var randIdx = Math.floor(Math.random() * pool1to4.length);
        targetCard = pool1to4[randIdx];
        labelNum = String(targetCard.num || (randIdx + 1));
        usedRandom = true;
      }

      if (!targetCard || !isSafeSkillPoint(targetCard.cx, targetCard.cy)) {
        skPickSt.textContent = '技能點不在畫面中間，已跳過';
        skPickSt.style.color = '#fbbf24';
        return;
      }

      clickTargetAndPoint(targetCard.el, targetCard.cx, targetCard.cy);

      if (!usedRandom) {
        pendingSkillConfirm = {
          at: lastSkillPick,
          screenSig: curSig,
          triedName: null,
          triedNum: labelNum
        };
      } else {
        pendingSkillConfirm = null;
      }

      if (usedRandom) {
        skPickSt.textContent = hasNamePick
          ? '中間無指定技能字，隨機點第 ' + labelNum + ' 張卡'
          : '隨機點選第 ' + labelNum + ' 張卡 (共' + visibleCards.length + '張)';
        skPickSt.style.color = '#38bdf8';
      } else {
        skPickSt.textContent = '依編號點第 ' + labelNum + ' 張卡（2秒未變改隨機）';
        skPickSt.style.color = '#c084fc';
      }
    }

    function checkAndPickLevelUpSkill(now) {
      var promptEl = getUpgradePromptEl();
      if (!promptEl) {
        upgradeSeenAt = 0;
        pendingSkillConfirm = null;
        return;
      }
      if (!isAutoSkillEnabled()) {
        upgradeSeenAt = 0;
        pendingSkillConfirm = null;
        return;
      }
      if (skillPickBusy) return;

      if (pendingSkillConfirm) {
        var visNow = collectVisibleSkillCards(promptEl).filter(function (card) {
          return card && isSafeSkillPoint(card.cx, card.cy);
        });
        var curSigNow = getUpgradeScreenSignature(promptEl, visNow);
        if (curSigNow !== pendingSkillConfirm.screenSig) {
          pendingSkillConfirm = null;
        } else if (now - pendingSkillConfirm.at >= 2000) {
          skillPickBusy = true;
          setTimeout(function () {
            try {
              var pNow = getUpgradePromptEl();
              if (pNow && isAutoSkillEnabled()) {
                executeSkillSelection(performance.now(), true);
              }
            } finally {
              skillPickBusy = false;
              upgradeSeenAt = lastSkillPick;
            }
          }, 0);
          return;
        } else {
          return;
        }
      }

      if (now < lastSkillPick + 1400) return;

      if (!upgradeSeenAt) {
        upgradeSeenAt = now;
        skPickSt.textContent = '看到「請選擇一項強化」，尋找指定技能中...';
        skPickSt.style.color = '#fbbf24';
        return;
      }
      if (now - upgradeSeenAt < 1000) return;

      skillPickBusy = true;
      setTimeout(function () {
        try {
          if (hasUpgradePromptText() && isAutoSkillEnabled()) {
            executeSkillSelection(performance.now(), false);
          }
        } finally {
          skillPickBusy = false;
          upgradeSeenAt = lastSkillPick;
        }
      }, 0);
    }

    function analyzeBannerOnCanvas(c) {
      var W = 400, H = 225;
      var sc = d.createElement('canvas');
      sc.width = W;
      sc.height = H;
      var ctx = sc.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(c, 0, 0, W, H);
      var img = ctx.getImageData(0, 0, W, H).data;

      function isDark(x, y) {
        var idx = (y * W + x) * 4;
        var r = img[idx], g = img[idx + 1], b = img[idx + 2];
        return r < 52 && g < 52 && b < 62 && Math.abs(r - g) < 12 && Math.abs(g - b) < 12;
      }
      function isGold(x, y) {
        var idx = (y * W + x) * 4;
        var r = img[idx], g = img[idx + 1], b = img[idx + 2];
        return r > 188 && g > 142 && b < 98 && (r - b) > 105;
      }
      function isBrightWhite(x, y) {
        var idx = (y * W + x) * 4;
        var r = img[idx], g = img[idx + 1], b = img[idx + 2];
        return r > 212 && g > 212 && b > 212;
      }

      var bandRows = [];
      for (var y = Math.floor(H * 0.06); y <= Math.floor(H * 0.34); y++) {
        var darkCnt = 0, goldCnt = 0, whiteCnt = 0, spanCnt = 0;
        for (var x = Math.floor(W * 0.22); x <= Math.floor(W * 0.78); x++) {
          spanCnt++;
          if (isDark(x, y)) darkCnt++;
          else if (isGold(x, y)) goldCnt++;
          else if (isBrightWhite(x, y)) whiteCnt++;
        }
        if (darkCnt / spanCnt > 0.75) {
          bandRows.push({ y: y, gold: goldCnt, white: whiteCnt });
        }
      }

      if (bandRows.length < 14 || bandRows.length > 42) return null;

      var topY = bandRows[0].y;
      var botY = bandRows[bandRows.length - 1].y;
      if (botY - topY > bandRows.length * 1.25) return null;

      var totalGold = 0, totalWhite = 0;
      var leftTitleGold = 0;
      var nextBtnGold = [];
      var rightBtnGold = [];

      var firstRowBot = topY + Math.max(6, Math.floor((botY - topY) * 0.50));

      for (var yy = topY; yy <= botY; yy++) {
        for (var xx = Math.floor(W * 0.12); xx <= Math.floor(W * 0.88); xx++) {
          if (isGold(xx, yy)) {
            totalGold++;
            if (yy <= firstRowBot) {
              if (xx >= Math.floor(W * 0.12) && xx <= Math.floor(W * 0.38)) {
                leftTitleGold++;
              } else if (xx >= Math.floor(W * 0.48) && xx <= Math.floor(W * 0.72)) {
                nextBtnGold.push({ rx: xx / W, ry: yy / H });
              } else if (xx > Math.floor(W * 0.72) && xx <= Math.floor(W * 0.88)) {
                rightBtnGold.push({ rx: xx / W, ry: yy / H });
              }
            }
          } else if (isBrightWhite(xx, yy)) {
            totalWhite++;
          }
        }
      }

      if (leftTitleGold < 8 || totalWhite < 20 || totalGold < 18) return null;

      return {
        hasNextBtn: nextBtnGold.length >= 4 || rightBtnGold.length < 10,
        nextPts: nextBtnGold,
        rightPts: rightBtnGold,
        centerYRatio: ((topY + firstRowBot) / 2) / H
      };
    }

    function findVisibleNodeByExactOrPartialText(keywords, maxLen, exactFirst) {
      var limitLen = maxLen || 60;
      var roots = collectAllSearchableRoots();
      var exactHit = null;
      var partialHit = null;
      var partialLen = 9999;

      for (var rIdx = 0; rIdx < roots.length; rIdx++) {
        var root = roots[rIdx];
        var all = [];
        try {
          all = Array.from(root.querySelectorAll('button, a, span, div, p, label, li, td, h1, h2, h3, h4, strong, input, select, option'));
        } catch (_) {}

        for (var i = 0; i < all.length; i++) {
          var el = all[i];
          if (ui && ui.contains(el)) continue;
          if (!isElementVisible(el)) continue;
          var txt = getElementOwnOrText(el);
          if (!txt || txt.length > limitLen) continue;

          for (var k = 0; k < keywords.length; k++) {
            var kw = keywords[k];
            if (exactFirst && txt === kw) {
              exactHit = el;
              break;
            }
            if (txt.indexOf(kw) !== -1 && txt.length < partialLen) {
              partialHit = el;
              partialLen = txt.length;
            }
          }
          if (exactHit) break;
        }
        if (exactHit) break;
      }
      return exactHit || partialHit;
    }

    function detectCanvasCenterModal(c) {
      if (!c || !c.width || !c.height) return false;
      try {
        var W = 160, H = 90;
        var sc = d.createElement('canvas');
        sc.width = W; sc.height = H;
        var ctx = sc.getContext('2d');
        if (!ctx) return false;
        ctx.drawImage(c, 0, 0, W, H);
        var img = ctx.getImageData(0, 0, W, H).data;

        var centerDark = 0, centerTotal = 0;
        var edgeDark = 0, edgeTotal = 0;
        var goldBorderPts = 0;

        for (var y = 0; y < H; y++) {
          for (var x = 0; x < W; x++) {
            var idx = (y * W + x) * 4;
            var r = img[idx], g = img[idx + 1], b = img[idx + 2];
            var lum = (r + g + b) / 3;
            var inCenter = (x >= W * 0.25 && x <= W * 0.75 && y >= H * 0.16 && y <= H * 0.84);
            var inEdge = (x < W * 0.12 || x > W * 0.88);
            if (inCenter) {
              centerTotal++;
              if (lum < 48) centerDark++;
              if (r > 165 && g > 125 && b < 95 && (r - b) > 85) goldBorderPts++;
            } else if (inEdge) {
              edgeTotal++;
              if (lum < 42) edgeDark++;
            }
          }
        }
        return (centerDark / Math.max(1, centerTotal) > 0.55) &&
               (edgeDark / Math.max(1, edgeTotal) > 0.45) &&
               (goldBorderPts >= 12);
      } catch (_) {
        return false;
      }
    }

    function isMapSelectModalOpen() {
      if (findVisibleNodeByExactOrPartialText(
        ['準備好了嗎', '外面很危險', '這條路線的掉落物', '推薦 Lv', '怪物倍率', '亞丁庇佑', 'Lv.2開局', '魔法娃娃卡冊', '普通', '噩夢', '地獄'],
        120,
        false
      )) {
        return true;
      }
      if (getUpgradePromptEl()) return false;
      if (findVisibleNodeByExactOrPartialText(['你倒下了', '本局沒有拾取道具', '重新挑戰', '首領被擊敗', '立即前往', '下一關'], 30, false)) {
        return false;
      }
      var c = d.querySelector('canvas');
      return detectCanvasCenterModal(c);
    }

    function findReturnVillageButton() {
      var exactHit = findVisibleNodeByExactOrPartialText(['回到奇岩內城', '回到說話之島', '回到妖精森林', '回到古魯丁', '回到奇岩', '回到沙漠', '回到龍之谷', '回到海音', '回到村莊', '回村莊'], 18, false);
      if (exactHit) return exactHit;

      var roots = collectAllSearchableRoots();
      for (var rIdx = 0; rIdx < roots.length; rIdx++) {
        var nodes = [];
        try { nodes = Array.from(roots[rIdx].querySelectorAll('button, a, div, span')); } catch (_) {}
        for (var i = 0; i < nodes.length; i++) {
          var el = nodes[i];
          if (ui && ui.contains(el)) continue;
          if (!isElementVisible(el)) continue;
          var txt = getElementOwnOrText(el);
          if (txt && txt.length >= 3 && txt.length <= 12 && /^回到\S+$/.test(txt)) {
            return el;
          }
        }
      }
      return null;
    }

    function isDeathOrSettlementScreen() {
      if (findVisibleNodeByExactOrPartialText(['你倒下了', '本局沒有拾取道具', '重新挑戰'], 30, false)) {
        return true;
      }
      return false;
    }

    function isVillageScreenVisible() {
      if (isMapSelectModalOpen()) return true;
      if (isDeathOrSettlementScreen()) return false;
      if (findVisibleNodeByExactOrPartialText(['請選擇一項強化', '首領被擊敗', '立即前往', '下一關'], 30, false)) {
        return false;
      }
      var villageNpc = findVisibleNodeByExactOrPartialText(
        ['戰局傳送師', '天賦導師', '每日任務官', '挑戰傳送師', '榮譽榜管理員', '更新公告員', '進入遊戲', '天賦樹', '每日任務', '限時挑戰', '排行榜', '更新公告'],
        24,
        false
      );
      if (villageNpc) return true;

      if (mapCardClickedAt === 0 && modalClosedAt === 0) {
        return true;
      }
      return false;
    }

    // 選擇難易度（普通 / 噩夢 / 地獄）
    function selectDifficultyOption(targetDiff) {
      var desired = (targetDiff || '普通').trim();
      var roots = collectAllSearchableRoots();

      for (var rIdx = 0; rIdx < roots.length; rIdx++) {
        var selects = [];
        try { selects = Array.from(roots[rIdx].querySelectorAll('select')); } catch (_) {}
        for (var s = 0; s < selects.length; s++) {
          var sel = selects[s];
          if (ui && ui.contains(sel)) continue;
          for (var o = 0; o < sel.options.length; o++) {
            var optTxt = (sel.options[o].text || sel.options[o].value || '').trim();
            if (optTxt === desired || optTxt.indexOf(desired) !== -1) {
              sel.value = sel.options[o].value;
              sel.dispatchEvent(new Event('change', { bubbles: true }));
              return true;
            }
          }
        }
      }

      for (var rIdx2 = 0; rIdx2 < roots.length; rIdx2++) {
        var nodes = [];
        try { nodes = Array.from(roots[rIdx2].querySelectorAll('button, a, div, span, label, li, strong, b')); } catch (_) {}
        for (var i = 0; i < nodes.length; i++) {
          var el = nodes[i];
          if (ui && ui.contains(el)) continue;
          if (!isElementVisible(el)) continue;
          var txt = getElementOwnOrText(el);
          if (!txt || txt.length > 14) continue;
          if (txt === desired || txt === ('【' + desired + '】') || txt.indexOf(desired) !== -1) {
            if (txt.length <= 6) {
              var br = el.getBoundingClientRect();
              if (br.width >= 24 && br.width <= 200 && br.height >= 16 && br.height <= 90) {
                simulateRealMouseClick(el, br.left + br.width / 2, br.top + br.height / 2);
                return true;
              }
            }
          }
        }
      }
      return false;
    }

    // 選擇怪物倍率（1 ~ 10 倍）
    function selectMonsterRateOption(targetRateNum) {
      var desired = clampRate(targetRateNum);
      var labels = [
        desired + 'x',
        desired + 'X',
        desired + '倍',
        '×' + desired,
        'x' + desired,
        String(desired)
      ];
      var roots = collectAllSearchableRoots();

      for (var rIdx = 0; rIdx < roots.length; rIdx++) {
        var selects = [];
        try { selects = Array.from(roots[rIdx].querySelectorAll('select')); } catch (_) {}
        for (var s = 0; s < selects.length; s++) {
          var sel = selects[s];
          if (ui && ui.contains(sel)) continue;
          var hint = ((sel.name || '') + ' ' + (sel.id || '') + ' ' + (sel.getAttribute('aria-label') || '')).toLowerCase();
          if (hint.indexOf('rate') !== -1 || hint.indexOf('mob') !== -1 || hint.indexOf('倍率') !== -1) {
            for (var o = 0; o < sel.options.length; o++) {
              var ov = (sel.options[o].value || '').trim();
              var ot = (sel.options[o].text || '').trim();
              if (ov === String(desired) || ot.indexOf(desired + '倍') !== -1 || ot.indexOf(desired + 'x') !== -1) {
                sel.value = sel.options[o].value;
                sel.dispatchEvent(new Event('change', { bubbles: true }));
                return true;
              }
            }
          }
        }
      }

      for (var rIdx2 = 0; rIdx2 < roots.length; rIdx2++) {
        var nodes = [];
        try { nodes = Array.from(roots[rIdx2].querySelectorAll('button, a, div, span, label, li, strong, b')); } catch (_) {}
        for (var i = 0; i < nodes.length; i++) {
          var el = nodes[i];
          if (ui && ui.contains(el)) continue;
          if (!isElementVisible(el)) continue;
          var txt = getElementOwnOrText(el);
          if (!txt || txt.length > 14) continue;
          if (labels.indexOf(txt) !== -1) {
            var br = el.getBoundingClientRect();
            if (br.width >= 18 && br.width <= 180 && br.height >= 16 && br.height <= 90) {
              simulateRealMouseClick(el, br.left + br.width / 2, br.top + br.height / 2);
              return true;
            }
          }
        }
      }

      var plusBtn = findVisibleNodeByExactOrPartialText(['+', '＋'], 4, true);
      var minusBtn = findVisibleNodeByExactOrPartialText(['-', '−', '－'], 4, true);
      var bodyText = d.body ? (d.body.innerText || '') : '';
      var m = bodyText.match(/刷怪\s*[×x]\s*(\d+)/) ||
                bodyText.match(/[×x]\s*(\d+)\s*標準/) ||
                bodyText.match(/怪物倍率[^\d]*(\d+)/) ||
                bodyText.match(/(\d+)\s*倍/);
      var curRate = m ? clampRate(parseInt(m[1], 10)) : 1;

      if (curRate < desired && plusBtn) {
        var stepsUp = Math.min(10, desired - curRate);
        for (var u = 0; u < stepsUp; u++) {
          var pr = plusBtn.getBoundingClientRect();
          simulateRealMouseClick(plusBtn, pr.left + pr.width / 2, pr.top + pr.height / 2);
        }
        return true;
      }
      if (curRate > desired && minusBtn) {
        var stepsDown = Math.min(10, curRate - desired);
        for (var dn = 0; dn < stepsDown; dn++) {
          var mr = minusBtn.getBoundingClientRect();
          simulateRealMouseClick(minusBtn, mr.left + mr.width / 2, mr.top + mr.height / 2);
        }
        return true;
      }

      return true;
    }

    var modalDiffApplied = false;
    var modalOpt10kApplied = false;
    var modalOpt100kApplied = false;
    var modalRateApplied = false;
    var opt10kTries = 0;
    var opt100kTries = 0;
    var opt10kSnapshot = null;
    var opt100kSnapshot = null;
    var lastOptClickAt = 0;

    function sampleCheckboxRegionSnapshot(targetInfo) {
      if (!targetInfo) return null;
      var domChecked = null;
      try {
        if (targetInfo.el) {
          if (targetInfo.el.type === 'checkbox') domChecked = !!targetInfo.el.checked;
          else {
            var innerChk = targetInfo.el.querySelector('input[type="checkbox"]');
            if (innerChk) domChecked = !!innerChk.checked;
          }
        }
      } catch (_) {}

      var c = d.querySelector('canvas');
      if (!c || !c.width || !c.height) {
        return { domChecked: domChecked, pixelSum: null };
      }
      try {
        var rect = c.getBoundingClientRect();
        if (!rect || rect.width <= 0 || rect.height <= 0) {
          return { domChecked: domChecked, pixelSum: null };
        }
        var scaleX = c.width / rect.width;
        var scaleY = c.height / rect.height;
        var boxX = Math.max(0, Math.min(c.width - 24, Math.round((targetInfo.boxX - rect.left) * scaleX - 10)));
        var boxY = Math.max(0, Math.min(c.height - 24, Math.round((targetInfo.boxY - rect.top) * scaleY - 10)));
        var ctx = c.getContext('2d');
        if (!ctx) return { domChecked: domChecked, pixelSum: null };
        var px = ctx.getImageData(boxX, boxY, 20, 20).data;
        var sum = 0;
        for (var i = 0; i < px.length; i += 4) {
          sum += px[i] + px[i + 1] + px[i + 2];
        }
        return { domChecked: domChecked, pixelSum: sum };
      } catch (_) {
        return { domChecked: domChecked, pixelSum: null };
      }
    }

    function isCheckboxConfirmedChecked(beforeSnap, afterSnap) {
      if (!beforeSnap || !afterSnap) return false;
      if (afterSnap.domChecked === true && beforeSnap.domChecked !== true) return true;
      if (beforeSnap.pixelSum !== null && afterSnap.pixelSum !== null) {
        var diff = Math.abs(afterSnap.pixelSum - beforeSnap.pixelSum);
        if (diff > 650) return true;
      }
      return false;
    }

    function locateOptionTarget(keywords, is10k) {
      var vw = window.innerWidth || 1280;
      var vh = window.innerHeight || 720;
      var roots = collectAllSearchableRoots();
      var candidates = [];

      for (var rIdx = 0; rIdx < roots.length; rIdx++) {
        var nodes = [];
        try { nodes = Array.from(roots[rIdx].querySelectorAll('span, div, label, p, strong, b, button, a, input')); } catch (_) {}
        for (var i = 0; i < nodes.length; i++) {
          var el = nodes[i];
          if (ui && ui.contains(el)) continue;
          if (!isElementVisible(el)) continue;
          var txt = getElementOwnOrText(el);
          if (!txt || txt.length > 75) continue;
          if (txt.indexOf('Lv.2開局') !== -1 && txt.indexOf('亞丁庇佑') !== -1) continue;
          if (txt.indexOf('這條路線的掉落物') !== -1) continue;

          var matched = false;
          for (var k = 0; k < keywords.length; k++) {
            if (txt.indexOf(keywords[k]) !== -1) { matched = true; break; }
          }
          if (!matched) continue;

          var lr = el.getBoundingClientRect();
          var lcx = lr.left + lr.width / 2;
          var lcy = lr.top + lr.height / 2;
          var hit = null;
          try { hit = d.elementFromPoint(lcx, lcy); } catch (_) {}
          var isTopMost = !hit || el.contains(hit) || hit.contains(el);
          var inForegroundModal = (lr.left > vw * 0.14 && lr.top > vh * 0.55);
          var score = (inForegroundModal ? 0 : 100000) + (isTopMost ? 0 : 50000) + txt.length;
          var boxX = Math.max(vw * 0.16, lr.left - 36);
          var boxY = lcy;
          candidates.push({ el: el, cx: lcx, cy: lcy, boxX: boxX, boxY: boxY, score: score });
        }
      }

      if (candidates.length > 0) {
        candidates.sort(function (a, b) { return a.score - b.score; });
        return candidates[0];
      }

      var c = d.querySelector('canvas');
      var rect = c && c.getBoundingClientRect ? c.getBoundingClientRect() : {
        left: 0, top: 0, width: vw, height: vh
      };
      var ry = is10k ? 0.870 : 0.915;
      var textX = rect.left + rect.width * 0.265;
      var boxX = rect.left + rect.width * 0.228;
      var y = rect.top + rect.height * ry;
      return { el: c || d.body, cx: textX, cy: y, boxX: boxX, boxY: y };
    }

    function fireOptionClickPair(targetInfo) {
      simulateRealMouseClick(targetInfo.el, targetInfo.boxX, targetInfo.boxY);
      setTimeout(function () {
        simulateRealMouseClick(targetInfo.el, targetInfo.cx, targetInfo.cy);
      }, 120);
    }

    function stepOptionCheckboxUntilChecked(keywords, is10k, stateKey, now) {
      var is10kKey = stateKey === '10k';
      var alreadyDone = is10kKey ? modalOpt10kApplied : modalOpt100kApplied;
      if (alreadyDone) return { done: true, statusText: '' };

      var tries = is10kKey ? opt10kTries : opt100kTries;
      var snap = is10kKey ? opt10kSnapshot : opt100kSnapshot;
      var labelName = is10kKey ? '1萬 Lv.2開局' : '10萬 亞丁庇佑';
      var targetInfo = locateOptionTarget(keywords, is10k);

      if (tries > 0 && now - lastOptClickAt >= 350) {
        var afterSnap = sampleCheckboxRegionSnapshot(targetInfo);
        if (isCheckboxConfirmedChecked(snap, afterSnap)) {
          if (is10kKey) modalOpt10kApplied = true;
          else modalOpt100kApplied = true;
          return { done: true, statusText: '已確認勾選「' + labelName + '」' };
        }
      }

      if (tries >= 8) {
        if (is10kKey) modalOpt10kApplied = true;
        else modalOpt100kApplied = true;
        return { done: true, statusText: '已嘗試點選「' + labelName + '」8次，繼續下一步' };
      }

      if (tries === 0 || now - lastOptClickAt >= 650) {
        var beforeSnap = sampleCheckboxRegionSnapshot(targetInfo);
        if (is10kKey) {
          opt10kTries += 1;
          opt10kSnapshot = beforeSnap;
        } else {
          opt100kTries += 1;
          opt100kSnapshot = beforeSnap;
        }
        lastOptClickAt = now;
        fireOptionClickPair(targetInfo);
        return {
          done: false,
          statusText: '點選「' + labelName + '」中（第 ' + (is10kKey ? opt10kTries : opt100kTries) + '/8 次，點到勾為止）...'
        };
      }

      return {
        done: false,
        statusText: '等待確認「' + labelName + '」是否已打勾（第 ' + tries + '/8 次）...'
      };
    }

    function clickDepartButton() {
      var startBtn = findVisibleNodeByExactOrPartialText(['出發', '開始', '開始戰鬥', '進入戰鬥', '出戰'], 14, true);
      if (startBtn) {
        var r = startBtn.getBoundingClientRect();
        simulateRealMouseClick(startBtn, r.left + r.width / 2, r.top + r.height / 2);
        return getElementOwnOrText(startBtn) || '出發';
      }

      var c = d.querySelector('canvas');
      var rect = c && c.getBoundingClientRect ? c.getBoundingClientRect() : {
        left: 0, top: 0, width: window.innerWidth || 1280, height: window.innerHeight || 720
      };
      var mCal = loadMapCal();
      var dx = (mCal && Array.isArray(mCal) && mCal.length >= 3) ? mCal[2].rx : 0.500;
      var dy = (mCal && Array.isArray(mCal) && mCal.length >= 3) ? mCal[2].ry : 0.935;
      simulateRealMouseClick(c || d.body, rect.left + rect.width * dx, rect.top + rect.height * dy);
      return '出發';
    }

    var MAP_LV_LABELS = {
      '說話之島': ['推薦 Lv9', '推薦Lv9', 'Lv9'],
      '妖精森林': ['推薦 Lv14', '推薦Lv14', 'Lv14'],
      '古魯丁': ['推薦 Lv17', '推薦Lv17', 'Lv17'],
      '奇岩': ['推薦 Lv19', '推薦Lv19', 'Lv19'],
      '沙漠': ['推薦 Lv22', '推薦Lv22', 'Lv22'],
      '龍之谷地監': ['推薦 Lv24', '推薦Lv24', 'Lv24'],
      '龍之谷': ['推薦 Lv32', '推薦Lv32', 'Lv32'],
      '海音': ['推薦 Lv40', '推薦Lv40', 'Lv40']
    };

    var MAP_GRID_COORDS = {
      '說話之島': { rx: 0.18, ry: 0.28 },
      '古魯丁': { rx: 0.48, ry: 0.28 },
      '沙漠': { rx: 0.78, ry: 0.28 },
      '奇岩': { rx: 0.18, ry: 0.48 },
      '龍之谷': { rx: 0.48, ry: 0.48 },
      '龍之谷地監': { rx: 0.78, ry: 0.48 },
      '妖精森林': { rx: 0.18, ry: 0.67 },
      '海音': { rx: 0.48, ry: 0.67 }
    };

    var mapSelectSeqStep = 0;
    var mapClickedAt = 0;
    var departDelayTimer = null;
    var confirmModalEnteredAt = 0;
    var diffAppliedAt = 0;
    var rateAppliedAt = 0;
    var opt10kAppliedAt = 0;
    var opt100kAppliedAt = 0;
    var STEP_INTERVAL_MS = 700;

    function clearDepartDelayTimer() {
      if (departDelayTimer) {
        clearTimeout(departDelayTimer);
        departDelayTimer = null;
      }
    }

    function scheduleDepart2sActions() {
      clearDepartDelayTimer();
      departDelayTimer = setTimeout(function () {
        departDelayTimer = null;
        if (isDeathOrSettlementScreen()) return;
        triggerAutoBattleActions();
      }, 2000);
    }

    function clickElementCenterReliable(el) {
      if (!el || !el.getBoundingClientRect) return false;
      try { if (el.scrollIntoView) el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); } catch (_) {}
      var r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return false;
      var cx = r.left + r.width / 2;
      var cy = r.top + r.height / 2;
      simulateRealMouseClick(el, cx, cy);
      return true;
    }

    function findMapCardTarget(mapTarget) {
      var lvKeywords = MAP_LV_LABELS[mapTarget] || ['推薦 Lv9'];
      var lvNode = findVisibleNodeByExactOrPartialText(lvKeywords, 24, false);
      var baseNode = lvNode || findVisibleNodeByExactOrPartialText([mapTarget], 30, false);
      if (!baseNode) return null;

      var cardTarget = baseNode;
      var p = baseNode.parentElement;
      for (var i = 0; i < 6 && p; i++) {
        if (!isElementVisible(p)) { p = p.parentElement; continue; }
        var pr = p.getBoundingClientRect();
        if (pr.width >= 90 && pr.width <= 460 && pr.height >= 40 && pr.height <= 200) {
          cardTarget = p;
          if (pr.width >= 120 && pr.width <= 360 && pr.height >= 45 && pr.height <= 140) {
            break;
          }
        }
        p = p.parentElement;
      }
      return cardTarget;
    }

    function clickMapOnCanvasFallback(c, mapTarget) {
      if (!c || !c.getBoundingClientRect) return false;
      var crect = c.getBoundingClientRect();
      if (crect.width <= 0 || crect.height <= 0) return false;

      var mCal = loadMapCal();
      if (mCal && Array.isArray(mCal) && mCal.length >= 2) {
        var ptCal = mCal[1];
        simulateRealMouseClick(c, crect.left + crect.width * ptCal.rx, crect.top + crect.height * ptCal.ry);
        return true;
      }

      var pt = MAP_GRID_COORDS[mapTarget] || { rx: 0.18, ry: 0.28 };
      simulateRealMouseClick(c, crect.left + crect.width * pt.rx, crect.top + crect.height * pt.ry);
      return true;
    }

    function handleMapSelectModalStep(now) {
      stopAutoEnterMovement();

      if (now - autoEnterStepAt < 300) return;
      autoEnterStepAt = now;

      var diffTarget = sAbDiff.value || '普通';
      var rateNum = clampRate(currentMobRate);
      var mapTarget = sAbMap.value || '說話之島';
      var want10k = !!(cAb10k && cAb10k.checked);
      var want100k = !!(cAb100k && cAb100k.checked);

      var itemDetailCloseBtn = findVisibleNodeByExactOrPartialText(['關閉'], 10, true);
      if (itemDetailCloseBtn && findVisibleNodeByExactOrPartialText(['使用間隔', '恢復體力', '恢復魔力'], 30, false)) {
        clickElementCenterReliable(itemDetailCloseBtn);
        updAbStatus('偵測到道具詳情視窗，已點「關閉」...', '#fbbf24');
        return;
      }

      if (mapSelectSeqStep === 0) {
        autoEnterStage = 'selecting_diff';
        if (!modalDiffApplied) {
          selectDifficultyOption(diffTarget);
          modalDiffApplied = true;
          diffAppliedAt = performance.now();
          mapSelectSeqStep = 1;
          updAbStatus('1/5 已套用難易度「' + diffTarget + '」，準備選地圖...', '#38bdf8');
          return;
        }
        mapSelectSeqStep = 1;
        diffAppliedAt = now - STEP_INTERVAL_MS;
        return;
      }

      if (mapSelectSeqStep === 1) {
        if (now - diffAppliedAt < STEP_INTERVAL_MS) return;
        autoEnterStage = 'selecting_map';
        var mapCard = findMapCardTarget(mapTarget);
        if (mapCard && clickElementCenterReliable(mapCard)) {
          mapSelectSeqStep = 2;
          mapClickedAt = performance.now();
          updAbStatus('2/5 已點地圖【' + mapTarget + '】，準備套用倍率...', '#38bdf8');
          return;
        }

        var c = d.querySelector('canvas');
        if (c && c.width > 0 && c.height > 0 && clickMapOnCanvasFallback(c, mapTarget)) {
          mapSelectSeqStep = 2;
          mapClickedAt = performance.now();
          updAbStatus('2/5 已點地圖【' + mapTarget + '】，準備套用倍率...', '#38bdf8');
          return;
        }

        updAbStatus('2/5 尋找地圖【' + mapTarget + '】中...', '#fbbf24');
        return;
      }

      if (mapSelectSeqStep === 2) {
        if (now - mapClickedAt < STEP_INTERVAL_MS) return;
        if (!modalRateApplied) {
          selectMonsterRateOption(rateNum);
          modalRateApplied = true;
          rateAppliedAt = performance.now();
          mapSelectSeqStep = 3;
          updAbStatus('3/5 已套用倍率「' + rateNum + '倍」，準備勾選...', '#38bdf8');
          return;
        }
        mapSelectSeqStep = 3;
        rateAppliedAt = now - STEP_INTERVAL_MS;
        return;
      }

      if (mapSelectSeqStep === 3) {
        if (now - rateAppliedAt < STEP_INTERVAL_MS) return;

        if (want10k && !modalOpt10kApplied) {
          var res10k = stepOptionCheckboxUntilChecked(['1萬 Lv.2開局', 'Lv.2開局', '1萬'], true, '10k', now);
          opt10kAppliedAt = now;
          updAbStatus('4/5 ' + res10k.statusText, res10k.done ? '#4ade80' : '#fbbf24');
          if (!res10k.done) return;
        }

        if (want100k && !modalOpt100kApplied) {
          var res100k = stepOptionCheckboxUntilChecked(['亞丁庇佑', '10萬'], false, '100k', now);
          opt100kAppliedAt = now;
          updAbStatus('4/5 ' + res100k.statusText, res100k.done ? '#4ade80' : '#fbbf24');
          if (!res100k.done) return;
        }

        mapSelectSeqStep = 4;
        opt100kAppliedAt = now - STEP_INTERVAL_MS;
        return;
      }

      if (mapSelectSeqStep === 4) {
        var prevAt = opt100kAppliedAt || opt10kAppliedAt || rateAppliedAt || mapClickedAt || diffAppliedAt;
        if (now - prevAt < STEP_INTERVAL_MS) return;
        var confirmOkNode = findVisibleNodeByExactOrPartialText(['確定'], 10, true);
        if (confirmOkNode) {
          clickElementCenterReliable(confirmOkNode);
          updAbStatus('5/5 滑鼠點選「確定」...', '#38bdf8');
          return;
        }

        var btnLabel = clickDepartButton();
        autoEnterStage = 'entering';
        mapCardClickedAt = performance.now();
        mapSelectSeqStep = 0;
        mapClickedAt = 0;
        confirmModalEnteredAt = 0;
        diffAppliedAt = 0;
        rateAppliedAt = 0;
        opt10kAppliedAt = 0;
        opt100kAppliedAt = 0;
        scheduleDepart2sActions();
        updAbStatus('5/5 已點「' + btnLabel + '」[' + diffTarget + '/' + rateNum + '倍]，2秒後自動開啟秒數與畫圈...', '#4ade80');
      }
    }

    var npcRoutineStarted = false;
    var npcRoutineDoneAt = 0;

    function resetNpcRoutine() {
      npcRoutineStarted = false;
      npcRoutineDoneAt = 0;
      stopAutoEnterMovement();
    }

    function interactWithNpcOnce() {
      var npcNode = findVisibleNodeByExactOrPartialText(['戰局傳送師'], 24, false);
      var c = d.querySelector('canvas');
      var crect = c && c.getBoundingClientRect ? c.getBoundingClientRect() : {
        left: 0, top: 0, width: window.innerWidth || 1280, height: window.innerHeight || 720
      };
      var tx = null, ty = null;
      if (npcNode) {
        var nr = npcNode.getBoundingClientRect();
        tx = nr.left + nr.width / 2;
        ty = nr.top + nr.height / 2 + 24;
      } else {
        var cal = loadNpcCal();
        tx = crect.left + crect.width * (cal ? cal.rx : 0.14);
        ty = crect.top + crect.height * (cal ? cal.ry : 0.28);
      }
      if (tx !== null && ty !== null) {
        simulateRealMouseClick(npcNode || c, tx, ty);
      }
      sendK({ type: 'keydown', key: ' ', code: 'Space', keyCode: 32 });
      setTimeout(function () {
        sendK({ type: 'keyup', key: ' ', code: 'Space', keyCode: 32 });
      }, 60);
    }

    function startSpawnLeft3sUp1sRoutine() {
      if (npcRoutineStarted) return;
      npcRoutineStarted = true;
      autoEnterStage = 'walking_npc';
      stopAutoEnterMovement();
      foc();

      updAbStatus('找 NPC：出生點往左走 3.2 秒...', '#fbbf24');
      sendK({ type: 'keydown', key: 'a', code: 'KeyA', keyCode: 65 });

      autoEnterWalkTimer = setTimeout(function () {
        sendK({ type: 'keyup', key: 'a', code: 'KeyA', keyCode: 65 });
        if (isMapSelectModalOpen() || !cAbEn.checked || !cAbNpc.checked || battleAutoTriggered) {
          npcRoutineStarted = false;
          return;
        }

        updAbStatus('找 NPC：再往上走 0.9 秒...', '#fbbf24');
        sendK({ type: 'keydown', key: 'w', code: 'KeyW', keyCode: 87 });

        autoEnterWalkTimer = setTimeout(function () {
          sendK({ type: 'keyup', key: 'w', code: 'KeyW', keyCode: 87 });
          if (isMapSelectModalOpen() || !cAbEn.checked || !cAbNpc.checked || battleAutoTriggered) {
            npcRoutineStarted = false;
            return;
          }
          updAbStatus('找 NPC：已走完左3.2秒+上0.9秒，互動開啟選圖...', '#38bdf8');
          interactWithNpcOnce();
          npcRoutineStarted = false;
          npcRoutineDoneAt = performance.now();
        }, 900);
      }, 3200);
    }

    function handleVillageNpcStep(now) {
      if (isMapSelectModalOpen()) {
        resetNpcRoutine();
        handleMapSelectModalStep(now);
        return;
      }
      if (npcRoutineStarted) return;

      if (npcRoutineDoneAt > 0) {
        if (now - npcRoutineDoneAt >= 1400) {
          npcRoutineDoneAt = now;
          interactWithNpcOnce();
        }
        return;
      }

      if (now - autoEnterStepAt < 400) return;
      autoEnterStepAt = now;
      startSpawnLeft3sUp1sRoutine();
    }

    function triggerAutoBattleActions() {
      var wantSpr = !!(cAbSpr && cAbSpr.checked);
      var wantE = !!(cAbE && cAbE.checked);
      if (!wantSpr && !wantE) return;

      stopAutoEnterMovement();
      var sec = normSpiralSec(sAbSec.value);

      battleGraceUntil = performance.now() + 4000;
      pScr = false;
      pSkl = false;

      if (wantSpr) {
        spRng.value = String(sec);
        spRl.textContent = rTxt(sec);
        if (mode !== 'spiral') {
          mode = 'spiral';
          updMode();
        }
        if (!movePlay) {
          startMove();
        }
      }

      if (wantE) {
        if (!ePlay) {
          startE();
        }
      }

      battleAutoTriggered = true;
      autoEnterStage = 'entered_battle';
      updAbStatus();
    }

    var lastDeathClickAt = 0;

    function checkAutoBattleEntry() {
      var now = performance.now();

      if (isDeathOrSettlementScreen()) {
        if (battleAutoTriggered || movePlay || ePlay || mapCardClickedAt > 0 || modalClosedAt > 0) {
          stopForSettlement('偵測到倒下/結算，已重設並準備回村找 NPC...');
        }
        var retBtn = findReturnVillageButton();
        if (retBtn && (now - lastDeathClickAt > 1200)) {
          lastDeathClickAt = now;
          var rr = retBtn.getBoundingClientRect();
          simulateRealMouseClick(retBtn, rr.left + rr.width / 2, rr.top + rr.height / 2);
          updAbStatus('已點擊「' + getElementOwnOrText(retBtn) + '」回村，即將重設找 NPC...', '#fbbf24');
        }
        return;
      }

      var modalNow = isMapSelectModalOpen();

      if (modalNow) {
        if (!wasModalOpen) {
          mapSelectSeqStep = 0;
          modalDiffApplied = false;
          modalRateApplied = false;
          modalOpt10kApplied = false;
          modalOpt100kApplied = false;
          opt10kTries = 0;
          opt100kTries = 0;
          opt10kSnapshot = null;
          opt100kSnapshot = null;
        }
        wasModalOpen = true;
        modalOpenedAt = now;
        villageConfirmStreak = 0;
        battleDetectStreak = 0;
        if (cAbEn && cAbEn.checked && !battleAutoTriggered) {
          handleMapSelectModalStep(now);
        }
        return;
      } else if (wasModalOpen) {
        wasModalOpen = false;
        modalClosedAt = now;
        mapSelectSeqStep = 0;
        battleAutoTriggered = false;
      }

      if (battleAutoTriggered || movePlay || ePlay || mapCardClickedAt > 0 || modalClosedAt > 0) {
        var explicitVillageNpc = findVisibleNodeByExactOrPartialText(
          ['戰局傳送師', '天賦導師', '每日任務官', '挑戰傳送師', '榮譽榜管理員', '更新公告員'],
          24,
          false
        );
        if (explicitVillageNpc) {
          battleAutoTriggered = false;
          resetAutoEnterState();
          if (movePlay) stopMove('已回村莊，停止戰鬥移動');
          if (ePlay) stopE();
          updAbStatus('已回村莊，自動重設並準備尋找「戰局傳送師」...', '#38bdf8');
          if (cAbEn && cAbEn.checked && !npcCalMode && mapCalStep === 0) {
            handleVillageNpcStep(now);
          }
        }
        return;
      }

      var inVillage = isVillageScreenVisible();
      if (inVillage) {
        villageConfirmStreak += 1;
        battleDetectStreak = 0;
        if (cAbEn && cAbEn.checked && !battleAutoTriggered && !npcCalMode && mapCalStep === 0) {
          handleVillageNpcStep(now);
        }
        return;
      }

      villageConfirmStreak = 0;
    }

    function checkAndHandleStageBanner() {
      var now = performance.now();
      runAutoFillLogin(false);
      checkAutoBattleEntry();
      checkAndPickLevelUpSkill(now);

      if (!cClr.checked || calMode) {
        bannerActive = false;
        settleConfirmCount = 0;
        return;
      }

      var nextDom = findDomByText(['立即前往', '下一關', '繼續挑戰', '前往下一關'], 25);
      var settleDom = findDomByText(['你倒下了', '本局沒有拾取道具', '重新挑戰'], 25);

      var c = d.querySelector('canvas');
      var crect = c ? c.getBoundingClientRect() : null;
      var canvasBanner = null;
      if (!nextDom && !settleDom && c && c.width && c.height && crect && crect.width > 0 && crect.height > 0) {
        try { canvasBanner = analyzeBannerOnCanvas(c); } catch (_) { canvasBanner = null; }
      }

      var hasSettleSignal = !!settleDom;

      if (!hasSettleSignal) {
        settleConfirmCount = 0;
      }

      var isBannerPresentNow = !!(nextDom || hasSettleSignal || canvasBanner);
      if (!isBannerPresentNow) {
        bannerActive = false;
        return;
      }

      if (bannerActive || now < bannerCooldownUntil) return;

      if (nextDom) {
        settleConfirmCount = 0;
        bannerActive = true;
        bannerCooldownUntil = now + 4500;
        battleGraceUntil = now + 4500;
        var r1 = nextDom.getBoundingClientRect();
        simulateRealMouseClick(nextDom, r1.left + r1.width / 2, r1.top + r1.height / 2);
        updCalText('已點「' + (getElementOwnOrText(nextDom) || '立即前往') + '」，繼續下一關...');
        return;
      }

      if (canvasBanner && canvasBanner.hasNextBtn) {
        settleConfirmCount = 0;
        bannerActive = true;
        bannerCooldownUntil = now + 4500;
        battleGraceUntil = now + 4500;
        var cal = loadCal();
        var gx, gy;
        if (cal) {
          gx = crect.left + crect.width * cal.rx;
          gy = crect.top + crect.height * cal.ry;
        } else if (canvasBanner.nextPts && canvasBanner.nextPts.length > 0) {
          var avgX = canvasBanner.nextPts.reduce(function (s, p) { return s + p.rx; }, 0) / canvasBanner.nextPts.length;
          var avgY = canvasBanner.nextPts.reduce(function (s, p) { return s + p.ry; }, 0) / canvasBanner.nextPts.length;
          gx = crect.left + crect.width * avgX;
          gy = crect.top + crect.height * avgY;
        } else {
          gx = crect.left + crect.width * 0.62;
          gy = crect.top + crect.height * canvasBanner.centerYRatio;
        }
        simulateRealMouseClick(c, gx, gy);
        updCalText('偵測到過關橫幅，已點「立即前往 / 下一關」');
        return;
      }

      if (hasSettleSignal) {
        settleConfirmCount += 1;
        if (settleConfirmCount < 2) {
          updCalText('疑似結算信號 (第 1/2 次確認中)...');
          return;
        }

        settleConfirmCount = 0;
        bannerActive = true;
        bannerCooldownUntil = now + 4500;

        if (settleDom) {
          var r2 = settleDom.getBoundingClientRect();
          simulateRealMouseClick(settleDom, r2.left + r2.width / 2, r2.top + r2.height / 2);
          updCalText('連續 2 次確認結算，已停止執行');
          stopForSettlement('關卡已結算，已停止（可重新啟用）');
        }
      }
    }

    if (window.__MACRO_BANNER_INTERVAL__) {
      clearInterval(window.__MACRO_BANNER_INTERVAL__);
    }
    bannerMonitorInterval = setInterval(checkAndHandleStageBanner, 500);
    window.__MACRO_BANNER_INTERVAL__ = bannerMonitorInterval;

    function anyActive() { return movePlay || ePlay; }
    function anyP() { return pScr || pSkl; }

    function tapKeyE() {
      sendK({ type: 'keydown', key: 'e', code: 'KeyE', keyCode: 69 });
      sendK({ type: 'keypress', key: 'e', code: 'KeyE', keyCode: 69, charCode: 101 });
      if (eUpTimer) clearTimeout(eUpTimer);
      eUpTimer = setTimeout(function () {
        sendK({ type: 'keyup', key: 'e', code: 'KeyE', keyCode: 69 });
      }, 40);
    }

    function clearETimer() {
      if (eTimer) { clearInterval(eTimer); eTimer = null; }
      if (eUpTimer) { clearTimeout(eUpTimer); eUpTimer = null; }
      sendK({ type: 'keyup', key: 'e', code: 'KeyE', keyCode: 69 });
    }

    function updEUI() {
      bEPly.disabled = ePlay;
      bEStp.disabled = !ePlay;
      if (!ePlay) {
        eStEl.textContent = '已停止';
        eStEl.style.color = '#9ca3af';
      } else if (pSkl) {
        eStEl.textContent = '點技能暫停中';
        eStEl.style.color = '#fbbf24';
      } else if (pScr) {
        eStEl.textContent = '畫面停止暫停中';
        eStEl.style.color = '#fbbf24';
      } else {
        eStEl.textContent = '執行中 (每秒 1 次)';
        eStEl.style.color = '#4ade80';
      }
    }

    function syncE() {
      if (ePlay && !anyP()) {
        if (!eTimer) {
          tapKeyE();
          eTimer = setInterval(function () {
            if (ePlay && !anyP()) tapKeyE();
            else clearETimer();
          }, 1000);
        }
      } else {
        clearETimer();
      }
      updEUI();
    }

    function startE() {
      ePlay = true;
      pScr = false;
      pSkl = false;
      settleConfirmCount = 0;
      foc();
      clearETimer();
      syncE();
      ensureMon();
    }

    function stopE() {
      ePlay = false;
      settleConfirmCount = 0;
      clearETimer();
      updEUI();
      if (!anyActive()) stopMon();
    }

    bEPly.onclick = startE;
    bEStp.onclick = stopE;

    var CIRCLE_DEG_STEP = 28;
    var circleAngleDeg = 0;

    function relOnce() {
      MK.forEach(function (x) {
        sendK({ type: 'keyup', key: x.k, code: x.c, keyCode: x.kc });
      });
      held.clear();
    }
    function tapRel() {
      MK.forEach(function (x) {
        sendK({ type: 'keydown', key: x.k, code: x.c, keyCode: x.kc });
      });
      rt.push(setTimeout(function () {
        relOnce();
      }, 20));
    }
    function fRel(inc) {
      rt.forEach(clearTimeout);
      rt = [];
      relOnce();
      if (inc) tapRel();
      [45, 110, 200].forEach(function (dl) {
        rt.push(setTimeout(function () {
          if (!movePlay || pScr || pSkl || rec) relOnce();
        }, dl));
      });
    }
    function clrT() {
      pt.forEach(clearTimeout);
      pt = [];
      if (typeof clearSpiralTimers === 'function') {
        clearSpiralTimers();
      } else if (spT) {
        clearTimeout(spT);
        spT = null;
      }
      spHoldRemainingSec = 0;
      relOnce();
    }
    function schRec(off, id0) {
      if (!movePlay || anyP() || id0 !== rid || !ev.length) return;
      clrT();
      ev.forEach(function (x) {
        if (x.time >= off) {
          pt.push(setTimeout(function () {
            if (movePlay && !anyP() && id0 === rid) sendK(x);
          }, x.time - off));
        }
      });
      pt.push(setTimeout(function () {
        if (movePlay && !anyP() && id0 === rid) {
          relOnce();
          schRec(0, id0);
        }
      }, Math.max(50, ld - off)));
    }
    function dirK(dx, dy) {
      var ar = spKs.value === 'arrows', ks = [];
      if (dx > .32) ks.push(ar ? { k: 'ArrowRight', c: 'ArrowRight', kc: 39 } : { k: 'd', c: 'KeyD', kc: 68 });
      else if (dx < -.32) ks.push(ar ? { k: 'ArrowLeft', c: 'ArrowLeft', kc: 37 } : { k: 'a', c: 'KeyA', kc: 65 });
      if (dy > .32) ks.push(ar ? { k: 'ArrowDown', c: 'ArrowDown', kc: 40 } : { k: 's', c: 'KeyS', kc: 83 });
      else if (dy < -.32) ks.push(ar ? { k: 'ArrowUp', c: 'ArrowUp', kc: 38 } : { k: 'w', c: 'KeyW', kc: 87 });
      return ks;
    }
    function appSp(nks) {
      if (!movePlay || anyP()) {
        relOnce();
        return;
      }
      var ns = new Set(nks.map(function (x) { return x.c; }));
      MK.forEach(function (x) {
        if (held.has(x.c) && !ns.has(x.c)) {
          sendK({ type: 'keyup', key: x.k, code: x.c, keyCode: x.kc });
          held.delete(x.c);
        }
      });
      nks.forEach(function (x) {
        if (!held.has(x.c)) {
          sendK({ type: 'keydown', key: x.k, code: x.c, keyCode: x.kc });
          held.add(x.c);
        }
      });
    }

    var spHoldRemainingSec = 0;
    var spTickInterval = null;

    function clearSpiralTimers() {
      if (spT) {
        clearTimeout(spT);
        spT = null;
      }
      if (spTickInterval) {
        clearInterval(spTickInterval);
        spTickInterval = null;
      }
    }

    function updMoveSt() {
      if (!movePlay) return;
      var curDeg = ((circleAngleDeg % 360) + 360) % 360;
      if (pSkl) stEl.textContent = '移動狀態：點技能暫停（點完接續）';
      else if (pScr) stEl.textContent = '移動狀態：畫面停止暫停';
      else if (mode === 'spiral') {
        var remTxt = spHoldRemainingSec > 0 ? ('，剩 ' + spHoldRemainingSec + ' 秒') : '';
        stEl.textContent = '移動狀態：轉圈中 (' + Math.round(curDeg) + '° / ' + rTxt(spRng.value) + remTxt + ')';
      } else {
        stEl.textContent = '移動狀態：循環中（F2 停止）';
      }
    }

    function stpSp(id0) {
      clearSpiralTimers();
      if (!movePlay || mode !== 'spiral' || anyP() || id0 !== rid) {
        spHoldRemainingSec = 0;
        relOnce();
        return;
      }
      var holdSec = normSpiralSec(spRng.value);
      var holdMs = Math.round(holdSec * 1000);
      var rad = (circleAngleDeg * Math.PI) / 180;
      var vx = Math.cos(rad);
      var vy = Math.sin(rad);

      appSp(dirK(vx, vy));
      spHoldRemainingSec = holdSec;
      updMoveSt();

      spTickInterval = setInterval(function () {
        if (!movePlay || mode !== 'spiral' || anyP() || id0 !== rid) {
          clearSpiralTimers();
          relOnce();
          return;
        }
        if (spHoldRemainingSec > 0.2) {
          spHoldRemainingSec = Math.max(0.2, Math.round((spHoldRemainingSec - 0.2) * 10) / 10);
          updMoveSt();
        }
      }, 200);

      spT = setTimeout(function () {
        clearSpiralTimers();
        if (movePlay && mode === 'spiral' && !anyP() && id0 === rid) {
          circleAngleDeg = (circleAngleDeg + CIRCLE_DEG_STEP) % 360;
          angIdx = Math.floor(circleAngleDeg / 90) % ANGLES.length;
          ss += 1;
          stpSp(id0);
        } else {
          spHoldRemainingSec = 0;
          relOnce();
        }
      }, holdMs);
    }

    function resumeAllAfterPause() {
      if (anyP()) return;
      if (movePlay) {
        updMoveSt();
        if (mode === 'spiral') stpSp(rid);
        else schRec(0, rid);
      }
      if (ePlay) {
        syncE();
      }
    }

    function pauseFor(reason) {
      if (!anyActive()) return;
      if (reason === 'skill') { if (pSkl) return; pSkl = true; }
      else if (reason === 'screen') { if (pScr) return; pScr = true; }
      if (movePlay) { clrT(); fRel(true); updMoveSt(); }
      if (ePlay) { syncE(); }
    }

    function clearPauseFor(reason) {
      if (reason === 'skill' && pSkl) {
        pSkl = false;
        if (!pScr) resumeAllAfterPause();
      } else if (reason === 'screen' && pScr) {
        pScr = false;
        if (!pSkl) resumeAllAfterPause();
      }
    }

    function ensureMon() {
      if (raf !== null) return;
      lat = performance.now();
      lcs = samp() || '';
      function tick(now) {
        if (!anyActive()) { stopMon(); return; }
        if (cScr.checked && now >= battleGraceUntil) {
          var s = samp();
          if (s !== null) { if (s !== lcs) { lcs = s; lat = now; } }
          else lat = now;
          if (now - lat > Math.max(FT, 1800)) pauseFor('screen');
          else if (pScr) clearPauseFor('screen');
        } else if (pScr) {
          clearPauseFor('screen');
        }
        raf = requestAnimationFrame(tick);
      }
      raf = requestAnimationFrame(tick);
    }

    function stopMon() {
      if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
      if (skT) { clearTimeout(skT); skT = null; }
      pScr = false;
      pSkl = false;
    }

    function hSkl(e) {
      if (mapCalStep > 0 && e.type === 'mousedown' && e.button === 0 && !ui.contains(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        var cMap = d.querySelector('canvas');
        if (cMap) {
          var rMap = cMap.getBoundingClientRect();
          if (rMap.width > 0 && rMap.height > 0) {
            var rxMap = Math.max(0, Math.min(1, (e.clientX - rMap.left) / rMap.width));
            var ryMap = Math.max(0, Math.min(1, (e.clientY - rMap.top) / rMap.height));
            mapCalTemp.push({ rx: rxMap, ry: ryMap });
            showClickDot(e.clientX, e.clientY);
          }
        }
        if (mapCalStep < 3) {
          mapCalStep += 1;
          updAbStatus();
        } else {
          saveMapCal(mapCalTemp);
          mapCalStep = 0;
          mapCalTemp = [];
          updAbStatus('已完成選圖3點校準（難度→地圖→開始）！', '#4ade80');
        }
        return;
      }
      if (npcCalMode && e.type === 'mousedown' && e.button === 0 && !ui.contains(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        var cNpc = d.querySelector('canvas');
        if (cNpc) {
          var rNpc = cNpc.getBoundingClientRect();
          if (rNpc.width > 0 && rNpc.height > 0) {
            var rxNpc = Math.max(0, Math.min(1, (e.clientX - rNpc.left) / rNpc.width));
            var ryNpc = Math.max(0, Math.min(1, (e.clientY - rNpc.top) / rNpc.height));
            saveNpcCal({ rx: rxNpc, ry: ryNpc });
            showClickDot(e.clientX, e.clientY);
          }
        }
        npcCalMode = false;
        updAbStatus();
        return;
      }
      if (calMode && e.type === 'mousedown' && e.button === 0 && !ui.contains(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        var c = d.querySelector('canvas');
        if (c) {
          var r = c.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            var rx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
            var ry = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
            saveCal({ rx: rx, ry: ry });
            showClickDot(e.clientX, e.clientY);
          }
        }
        calMode = false;
        updCalText();
        return;
      }
      if (!anyActive() || !cSkl.checked || ui.contains(e.target)) return;
      if (e.type === 'mousedown' && e.button === 0 && !ui.contains(e.target)) {
        var clickedTxt = (e.target && (e.target.innerText || e.target.textContent) || '').trim();
        if (clickedTxt && clickedTxt.length <= 20 && /^(出發|開始戰鬥|進入戰鬥|出戰|開始冒險|挑戰|開始遊戲)$/.test(clickedTxt)) {
          battleAutoTriggered = false;
          mapCardClickedAt = performance.now();
          scheduleDepart2sActions();
          updAbStatus('已點「出發」，2 秒後自動開啟所選秒數與畫圈...', '#4ade80');
        }
      }
      var lc = e.type === 'mousedown' && e.button === 0;
      var sk = e.type === 'keydown' && !e.repeat && (/^[1-5]$/.test(e.key) || ['q', 'r', 'f', ' ', 'enter'].indexOf(e.key.toLowerCase()) !== -1);
      if (!lc && !sk) return;
      pauseFor('skill');
      if (skT) clearTimeout(skT);
      skT = setTimeout(function () { clearPauseFor('skill'); }, 350);
    }
    window.addEventListener('mousedown', hSkl, true);
    window.addEventListener('keydown', hSkl, true);

    function hRec(e) {
      if (!rec || mode !== 'record' || e.repeat || e.key === 'F2' || e.key === 'F3') return;
      var t = d.activeElement ? d.activeElement.tagName : '';
      if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return;
      ev.push({ type: e.type, key: e.key, code: e.code, keyCode: e.keyCode, time: performance.now() - st });
      stEl.textContent = '移動狀態：錄製中 (' + ev.length + ')';
    }

    function hKey(e) {
      if (e.key === 'F2' || e.code === 'F2') {
        e.preventDefault(); e.stopPropagation();
        if (movePlay) stopMove();
        else if (rec) { stopMove(); if (ev.length) startMove(); }
        else if (mode === 'spiral' || ev.length) startMove();
      } else if (e.key === 'F3' || e.code === 'F3') {
        e.preventDefault(); e.stopPropagation();
        if (ePlay) stopE();
        else startE();
      }
    }
    window.addEventListener('keydown', hKey, true);
    window.addEventListener('keydown', hRec, true);
    window.addEventListener('keyup', hRec, true);

    function startRec() {
      stopMove(); mode = 'record'; updMode(); ev = []; rec = true; st = performance.now();
      stEl.textContent = '移動狀態：錄製中...';
      bRec.disabled = true; bPly.disabled = true; bStp.disabled = false; foc();
    }

    function startMove() {
      if (mode === 'record' && !ev.length) return;
      rid += 1; var id0 = rid; rec = false; movePlay = true; pScr = false; pSkl = false; settleConfirmCount = 0;
      relOnce();
      if (mode === 'spiral') { angIdx = 0; ss = 0; circleAngleDeg = 0; } else ld = ev[ev.length - 1].time + 50;
      bRec.disabled = true; bPly.disabled = true; bStp.disabled = false; updMoveSt(); foc();
      clrT();
      if (!anyP()) {
        if (mode === 'spiral') stpSp(id0); else schRec(0, id0);
      }
      ensureMon();
    }

    function stopMove(customMsg) {
      rid += 1; rec = false; movePlay = false; settleConfirmCount = 0; clrT(); fRel(true);
      bRec.disabled = false; bPly.disabled = mode === 'record' ? !ev.length : false; bStp.disabled = true;
      stEl.textContent = customMsg || (mode === 'spiral' ? '移動狀態：畫圈已停止' : '移動狀態：待機 (' + ev.length + ' 動作)');
      if (!anyActive()) stopMon();
    }

    function stopForSettlement(reasonMsg) {
      ePlay = false;
      settleConfirmCount = 0;
      battleAutoTriggered = false;
      battleDetectStreak = 0;
      resetAutoEnterState();
      clearETimer();
      updEUI();
      updAbStatus('狀態：已結算停止，回村莊待命下一次進戰鬥', '#9ca3af');
      stopMove(reasonMsg || '已自動停止');
      stopMon();
    }

    function fullResetPlugin() {
      ePlay = false;
      settleConfirmCount = 0;
      clearETimer();
      updEUI();

      rid += 1;
      rec = false;
      movePlay = false;
      pScr = false;
      pSkl = false;
      clrT();
      fRel(false);

      angIdx = 0;
      ss = 0;
      bannerActive = false;
      bannerCooldownUntil = 0;
      calMode = false;
      try { localStorage.removeItem(CK); } catch (_) {}

      cAutoSk.checked = true;
      selectedSkillOrder = [];
      lastSkillPick = 0;
      skillCycleIdx = 0;
      upgradeSeenAt = 0;
      skillPickBusy = false;
      pendingSkillConfirm = null;
      pickBoxes.forEach(function (box) { box.checked = false; });
      skillEntries.forEach(function (entry) { entry.checked = false; });
      saveSkillEntries();
      renderSkillEntries();
      updSkillPickUI();

      currentMobRate = 1;
      currentDifficulty = '普通';
      sAbDiff.value = '普通';
      refreshRateButtonsUI();

      spRng.value = '1';
      spRl.textContent = rTxt(1);
      spKs.value = 'wasd';

      cClr.checked = true;
      cScr.checked = true;
      cSkl.checked = true;

      if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
      if (skT) { clearTimeout(skT); skT = null; }

      battleAutoTriggered = false;
      battleDetectStreak = 0;
      villageConfirmStreak = 0;
      updAbStatus();

      updMode();
      updCalText('已完全重置外掛狀態');
      stEl.textContent = '移動狀態：待機 (' + ev.length + ' 動作)';
    }

    bFullRst.onclick = fullResetPlugin;

    bRst.onclick = function () {
      rid += 1; var id0 = rid; clrT(); fRel(true); foc();
      if (movePlay && !anyP()) { if (mode === 'spiral') stpSp(id0); else schRec(0, id0); }
      stEl.textContent = movePlay ? '移動狀態：已重置方向鍵，繼續' : '移動狀態：已重置方向鍵 (' + ev.length + ')';
    };
    bSv.onclick = function () {
      if (!ev.length) { alert('沒有可存的動作！'); return; }
      var n = (mNm.value || mSel.value || '').trim();
      if (!n) { alert('請輸入腳本名稱！'); return; }
      var m = loadM(); m[n] = ev; saveM(m); refSel(n);
      stEl.textContent = '移動狀態：已存「' + n + '」';
    };
    bLd.onclick = function () {
      var n = mSel.value; if (!n) return;
      var m = loadM(); if (!m[n]) return;
      stopMove(); mode = 'record'; updMode();
      ev = m[n].map(function (x) { return Object.assign({}, x); });
      mNm.value = n; bPly.disabled = !ev.length;
      stEl.textContent = '移動狀態：已載入「' + n + '」';
    };
    bDl.onclick = function () {
      var n = mSel.value; if (!n) return;
      var m = loadM(); delete m[n]; saveM(m); refSel();
      stEl.textContent = '移動狀態：已刪除「' + n + '」';
    };

    bRec.onclick = startRec;
    bPly.onclick = startMove;
    bStp.onclick = function () { stopMove(); };
    spRng.value = String(abCfg.spiralSec);
    spRl.textContent = rTxt(abCfg.spiralSec);
    refSel();
    updMode();
    updEUI();
    runAutoFillLogin(false);
  }

  runMacroTool();
})();
