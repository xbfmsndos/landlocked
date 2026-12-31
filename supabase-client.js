(function () {
  'use strict';

  const SUPABASE_URL = 'https://qsjiciuvkpdzxoohlppf.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_OCAl9s_xmPVNdJ9xbUysYA_lOzL74uk';
  const PENDING_PROFILE_KEY = 'landlocked_pending_profile_v1';
  const WEB3FORMS_ACCESS_KEY = 'f3e4e423-c30b-4cd5-9342-0ae93edbc8fa';
  let bugCategory = 'Bug';

  let sb = null;
  let currentUser = null;
  let currentProfile = null;
  let authMode = 'signin'; // 'signin' | 'signup'
  let lbScope = 'daily'; // 'daily' | 'alltime'
  let lbTab = 'today'; // 'today' | 'yesterday'
  let lbMode = 'map'; // 'map' | 'pinit_195' | 'flags_195' | 'capitals_195' | 'outlines_195'
  const ALLTIME_MODES = {
    map: 'Country Blitz (195 UN)',
    pinit_195: 'Pin It (195 UN)',
    flags_195: 'Flag Quiz (195 UN)',
    capitals_195: 'Capital Quiz (195 UN)',
    outlines_195: 'Outline Quiz (195 UN)'
  };
  // Maps local app.bests keys (bestKeyFor) to Supabase mode_scores.mode_key
  const LOCAL_TO_ALLTIME_MODE = {
    map: 'map',
    pinit_countries: 'pinit_195',
    flag_countries: 'flags_195',
    capital_countries: 'capitals_195',
    outline_countries: 'outlines_195',
    pinit_195: 'pinit_195',
    flags_195: 'flags_195',
    capitals_195: 'capitals_195',
    outlines_195: 'outlines_195'
  };
  function resolveAllTimeModeKey(rawKey) {
    return LOCAL_TO_ALLTIME_MODE[rawKey] || null;
  }
  let syncTimer = null;
  let isSyncing = false;
  let latestDailyResult = null;

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isoToFlag(code) {
    if (!code || typeof code !== 'string') return '';
    const c = code.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(c)) return '';
    return String.fromCodePoint(0x1F1E6 + (c.charCodeAt(0) - 65), 0x1F1E6 + (c.charCodeAt(1) - 65));
  }

  function formatTimeFallback(ms) {
    if (window.LANDLOCKED_BRIDGE && window.LANDLOCKED_BRIDGE.formatTime) {
      return window.LANDLOCKED_BRIDGE.formatTime(ms);
    }
    const totalSec = Math.max(0, ms) / 1000;
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return String(mins).padStart(2, '0') + ':' + secs.toFixed(1).padStart(4, '0');
  }

  function toast(msg) {
    if (window.LANDLOCKED_BRIDGE && window.LANDLOCKED_BRIDGE.showToast) {
      window.LANDLOCKED_BRIDGE.showToast(msg);
    }
  }

  function getDateMetaForOffset(offsetDays) {
    const d = new Date();
    if (offsetDays) d.setDate(d.getDate() + offsetDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateStr = y + '-' + m + '-' + day;
    const epoch = new Date(2026, 0, 1);
    const dayNum = Math.max(1, Math.floor((new Date(y, d.getMonth(), d.getDate()) - epoch) / 86400000) + 1);
    return { dateStr, dayNum };
  }

  const ISO2_COUNTRIES = [
    ['AF','Afghanistan'],['AL','Albania'],['DZ','Algeria'],['AD','Andorra'],['AO','Angola'],
    ['AG','Antigua and Barbuda'],['AR','Argentina'],['AM','Armenia'],['AU','Australia'],['AT','Austria'],
    ['AZ','Azerbaijan'],['BS','Bahamas'],['BH','Bahrain'],['BD','Bangladesh'],['BB','Barbados'],
    ['BY','Belarus'],['BE','Belgium'],['BZ','Belize'],['BJ','Benin'],['BT','Bhutan'],
    ['BO','Bolivia'],['BA','Bosnia and Herzegovina'],['BW','Botswana'],['BR','Brazil'],['BN','Brunei'],
    ['BG','Bulgaria'],['BF','Burkina Faso'],['BI','Burundi'],['CV','Cabo Verde'],['KH','Cambodia'],
    ['CM','Cameroon'],['CA','Canada'],['CF','Central African Republic'],['TD','Chad'],['CL','Chile'],
    ['CN','China'],['CO','Colombia'],['KM','Comoros'],['CG','Congo'],['CD','DR Congo'],
    ['CR','Costa Rica'],["CI","Côte d'Ivoire"],['HR','Croatia'],['CU','Cuba'],['CY','Cyprus'],
    ['CZ','Czechia'],['DK','Denmark'],['DJ','Djibouti'],['DM','Dominica'],['DO','Dominican Republic'],
    ['EC','Ecuador'],['EG','Egypt'],['SV','El Salvador'],['GQ','Equatorial Guinea'],['ER','Eritrea'],
    ['EE','Estonia'],['SZ','Eswatini'],['ET','Ethiopia'],['FJ','Fiji'],['FI','Finland'],
    ['FR','France'],['GA','Gabon'],['GM','Gambia'],['GE','Georgia'],['DE','Germany'],
    ['GH','Ghana'],['GR','Greece'],['GD','Grenada'],['GT','Guatemala'],['GN','Guinea'],
    ['GW','Guinea-Bissau'],['GY','Guyana'],['HT','Haiti'],['HN','Honduras'],['HU','Hungary'],
    ['IS','Iceland'],['IN','India'],['ID','Indonesia'],['IR','Iran'],['IQ','Iraq'],
    ['IE','Ireland'],['IL','Israel'],['IT','Italy'],['JM','Jamaica'],['JP','Japan'],
    ['JO','Jordan'],['KZ','Kazakhstan'],['KE','Kenya'],['KI','Kiribati'],['XK','Kosovo'],
    ['KW','Kuwait'],['KG','Kyrgyzstan'],['LA','Laos'],['LV','Latvia'],['LB','Lebanon'],
    ['LS','Lesotho'],['LR','Liberia'],['LY','Libya'],['LI','Liechtenstein'],['LT','Lithuania'],
    ['LU','Luxembourg'],['MG','Madagascar'],['MW','Malawi'],['MY','Malaysia'],['MV','Maldives'],
    ['ML','Mali'],['MT','Malta'],['MH','Marshall Islands'],['MR','Mauritania'],['MU','Mauritius'],
    ['MX','Mexico'],['FM','Micronesia'],['MD','Moldova'],['MC','Monaco'],['MN','Mongolia'],
    ['ME','Montenegro'],['MA','Morocco'],['MZ','Mozambique'],['MM','Myanmar'],['NA','Namibia'],
    ['NR','Nauru'],['NP','Nepal'],['NL','Netherlands'],['NZ','New Zealand'],['NI','Nicaragua'],
    ['NE','Niger'],['NG','Nigeria'],['KP','North Korea'],['MK','North Macedonia'],['NO','Norway'],
    ['OM','Oman'],['PK','Pakistan'],['PW','Palau'],['PS','Palestine'],['PA','Panama'],
    ['PG','Papua New Guinea'],['PY','Paraguay'],['PE','Peru'],['PH','Philippines'],['PL','Poland'],
    ['PT','Portugal'],['QA','Qatar'],['RO','Romania'],['RU','Russia'],['RW','Rwanda'],
    ['KN','Saint Kitts and Nevis'],['LC','Saint Lucia'],['VC','Saint Vincent and the Grenadines'],
    ['WS','Samoa'],['SM','San Marino'],['ST','São Tomé and Príncipe'],['SA','Saudi Arabia'],
    ['SN','Senegal'],['RS','Serbia'],['SC','Seychelles'],['SL','Sierra Leone'],['SG','Singapore'],
    ['SK','Slovakia'],['SI','Slovenia'],['SB','Solomon Islands'],['SO','Somalia'],['ZA','South Africa'],
    ['KR','South Korea'],['SS','South Sudan'],['ES','Spain'],['LK','Sri Lanka'],['SD','Sudan'],
    ['SR','Suriname'],['SE','Sweden'],['CH','Switzerland'],['SY','Syria'],['TW','Taiwan'],
    ['TJ','Tajikistan'],['TZ','Tanzania'],['TH','Thailand'],['TL','Timor-Leste'],['TG','Togo'],
    ['TO','Tonga'],['TT','Trinidad and Tobago'],['TN','Tunisia'],['TR','Turkey'],['TM','Turkmenistan'],
    ['TV','Tuvalu'],['UG','Uganda'],['UA','Ukraine'],['AE','United Arab Emirates'],['GB','United Kingdom'],
    ['US','United States'],['UY','Uruguay'],['UZ','Uzbekistan'],['VU','Vanuatu'],['VA','Vatican City'],
    ['VE','Venezuela'],['VN','Vietnam'],['YE','Yemen'],['ZM','Zambia'],['ZW','Zimbabwe']
  ];

  const ISO2_DATA_NAME_ALIASES = {
    BS: 'The Bahamas',
    CG: 'Republic of the Congo',
    CD: 'Democratic Republic of the Congo',
    GM: 'The Gambia',
    FM: 'Federated States of Micronesia',
    MM: 'Myanmar (Burma)',
    PS: 'State of Palestine'
  };
  let iso2FlagUriCache = null;

  function getIso2FlagUri(code) {
    if (!code || typeof code !== 'string') return '';
    const c = code.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(c)) return '';
    if (!iso2FlagUriCache) {
      iso2FlagUriCache = Object.create(null);
      const list = (typeof window !== 'undefined' && Array.isArray(window.LANDLOCKED_QUIZ_ITEMS))
        ? window.LANDLOCKED_QUIZ_ITEMS
        : [];
      if (list.length) {
        const byName = Object.create(null);
        for (let i = 0; i < list.length; i++) {
          if (list[i] && list[i].n && list[i].f) {
            byName[list[i].n.toLowerCase()] = list[i].f;
          }
        }
        for (let i = 0; i < ISO2_COUNTRIES.length; i++) {
          const [iso, nm] = ISO2_COUNTRIES[i];
          const target = (ISO2_DATA_NAME_ALIASES[iso] || nm).toLowerCase();
          if (byName[target]) iso2FlagUriCache[iso] = byName[target];
        }
      }
    }
    return iso2FlagUriCache[c] || '';
  }

  function isoToFlagHtml(code) {
    if (!code || typeof code !== 'string') return '';
    const c = code.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(c)) return '';
    const uri = getIso2FlagUri(c);
    if (uri) {
      return '<img class="user-flag-img" src="' + uri + '" alt="' + c + '" title="' + c + '" decoding="async">';
    }
    const emoji = isoToFlag(c);
    return emoji ? escHtml(emoji) : '';
  }

  function populateCountrySelect(selectEl) {
    if (!selectEl || selectEl.options.length > 1) return;
    const frag = document.createDocumentFragment();
    ISO2_COUNTRIES.forEach(([code, name]) => {
      const opt = document.createElement('option');
      opt.value = code;
      opt.textContent = isoToFlag(code) + ' ' + name;
      frag.appendChild(opt);
    });
    selectEl.appendChild(frag);
  }

  function setAuthMessage(msg, type) {
    const el = document.getElementById('authMsg');
    if (!el) return;
    if (!msg) {
      el.textContent = '';
      el.className = 'auth-msg hidden';
      return;
    }
    el.textContent = msg;
    el.className = 'auth-msg ' + (type || 'info');
  }

  function updateHeaderAccountBtn() {
    const btn = document.getElementById('accountBtn');
    const label = document.getElementById('accountBtnLabel');
    const dot = document.getElementById('accountOnlineDot');
    if (!btn || !label) return;
    if (currentUser && currentProfile) {
      const flagHtml = isoToFlagHtml(currentProfile.country_code);
      label.innerHTML = (flagHtml ? flagHtml : '') + '<span class="account-uname">' + escHtml(currentProfile.username) + '</span>';
      btn.classList.add('signed-in');
      if (dot) dot.classList.remove('hidden');
      btn.title = 'Account & Sync (' + currentProfile.username + ')';
    } else if (currentUser) {
      label.textContent = 'Finish Setup';
      btn.classList.add('signed-in');
      if (dot) dot.classList.remove('hidden');
      btn.title = 'Choose your username';
    } else {
      label.textContent = 'Sign In';
      btn.classList.remove('signed-in');
      if (dot) dot.classList.add('hidden');
      btn.title = 'Sign in to join Global Leaderboards & sync stats';
    }
  }

  function renderAuthModalState() {
    const signedOutView = document.getElementById('authSignedOutView');
    const setupProfileView = document.getElementById('authSetupProfileView');
    const signedInView = document.getElementById('authSignedInView');
    if (!signedOutView || !setupProfileView || !signedInView) return;

    setAuthMessage('', '');
    populateCountrySelect(document.getElementById('authCountryInput'));
    populateCountrySelect(document.getElementById('setupCountryInput'));
    populateCountrySelect(document.getElementById('profileCountryInput'));

    signedOutView.classList.add('hidden');
    setupProfileView.classList.add('hidden');
    signedInView.classList.add('hidden');

    if (!currentUser) {
      signedOutView.classList.remove('hidden');
      const isSignup = authMode === 'signup';
      document.getElementById('authTabSignin').classList.toggle('active', !isSignup);
      document.getElementById('authTabSignup').classList.toggle('active', isSignup);
      document.getElementById('authSignupExtras').classList.toggle('hidden', !isSignup);
      document.getElementById('authSubmitBtn').textContent = isSignup ? 'Create Account' : 'Sign In';
      document.getElementById('authPasswordInput').setAttribute('autocomplete', isSignup ? 'new-password' : 'current-password');
    } else if (!currentProfile) {
      setupProfileView.classList.remove('hidden');
    } else {
      signedInView.classList.remove('hidden');
      const badgeFlagHtml = isoToFlagHtml(currentProfile.country_code);
      document.getElementById('profileBadgeTitle').innerHTML =
        (badgeFlagHtml ? badgeFlagHtml : '') + '<span>' + escHtml(currentProfile.username) + '</span>';
      document.getElementById('profileEmailSub').textContent = currentUser.email || '';
      document.getElementById('profileUsernameInput').value = currentProfile.username || '';
      document.getElementById('profileCountryInput').value = currentProfile.country_code || '';
    }
  }

  function openAuthModal(preferredMode) {
    if (preferredMode === 'signin' || preferredMode === 'signup') authMode = preferredMode;
    renderAuthModalState();
    const modal = document.getElementById('authModal');
    if (modal) modal.classList.add('visible');
  }

  function closeAuthModal() {
    const modal = document.getElementById('authModal');
    if (modal) modal.classList.remove('visible');
  }

  function openLeaderboardModal(tab, scope) {
    if (scope === 'daily' || scope === 'alltime') lbScope = scope;
    else if (tab === 'today' || tab === 'yesterday') lbScope = 'daily';
    if (tab === 'today' || tab === 'yesterday') lbTab = tab;
    const modal = document.getElementById('leaderboardModal');
    if (modal) modal.classList.add('visible');
    loadFullLeaderboard();
  }

  function closeLeaderboardModal() {
    const modal = document.getElementById('leaderboardModal');
    if (modal) modal.classList.remove('visible');
  }

  function validateUsername(raw) {
    const u = (raw || '').trim();
    if (!/^[A-Za-z0-9_-]{3,20}$/.test(u)) {
      return { ok: false, error: 'Username must be 3–20 characters (letters, numbers, _ or -).' };
    }
    return { ok: true, value: u };
  }

  async function fetchProfile(userId) {
    if (!sb || !userId) return null;
    const { data, error } = await sb
      .from('profiles')
      .select('id, username, country_code')
      .eq('id', userId)
      .maybeSingle();
    if (error) return null;
    return data || null;
  }

  async function ensurePendingProfileCreated() {
    if (!sb || !currentUser || currentProfile) return;
    let pending = null;
    try {
      pending = JSON.parse(localStorage.getItem(PENDING_PROFILE_KEY) || 'null');
    } catch (e) {}
    if (!pending || !pending.username) return;
    const cc = pending.country_code && /^[A-Z]{2}$/.test(pending.country_code) ? pending.country_code : null;
    const { data, error } = await sb
      .from('profiles')
      .insert({ id: currentUser.id, username: pending.username, country_code: cc })
      .select('id, username, country_code')
      .single();
    if (!error && data) {
      currentProfile = data;
      try { localStorage.removeItem(PENDING_PROFILE_KEY); } catch (e) {}
    }
  }

  function mergeBests(localBests, cloudBests) {
    const out = Object.assign({}, cloudBests || {});
    const loc = localBests || {};
    Object.keys(loc).forEach(k => {
      const a = loc[k];
      const b = out[k];
      if (!a) return;
      if (!b) { out[k] = a; return; }
      if (a.score > b.score || (a.score === b.score && a.timeMs < b.timeMs)) {
        out[k] = a;
      }
    });
    return out;
  }

  function mergeMastery(localM, cloudM) {
    const out = Object.assign({}, cloudM || {});
    const loc = localM || {};
    Object.keys(loc).forEach(k => {
      const a = loc[k];
      const b = out[k];
      if (!a) return;
      if (!b) { out[k] = a; return; }
      out[k] = {
        ok: Math.max(a.ok || 0, b.ok || 0),
        miss: Math.max(a.miss || 0, b.miss || 0),
        last: Math.max(a.last || 0, b.last || 0)
      };
    });
    return out;
  }

  function mergeDailyStats(localD, cloudD) {
    const a = localD || {};
    const b = cloudD || {};
    if (!a.lastDate) return b;
    if (!b.lastDate) return a;
    if (a.lastDate > b.lastDate) return a;
    if (b.lastDate > a.lastDate) return b;
    return {
      lastDate: a.lastDate,
      streak: Math.max(a.streak || 0, b.streak || 0),
      lastResult: a.lastResult || b.lastResult
    };
  }

  async function syncProgressWithCloud(showFeedback) {
    if (!sb || !currentUser || !currentProfile || !window.LANDLOCKED_BRIDGE || isSyncing) return;
    isSyncing = true;
    const statusEl = document.getElementById('profileSyncStatus');
    if (statusEl) statusEl.textContent = 'Syncing...';
    try {
      const local = window.LANDLOCKED_BRIDGE.getLocalProgress();
      const { data: cloudRow } = await sb
        .from('user_progress')
        .select('bests, daily_stats, mastery')
        .eq('user_id', currentUser.id)
        .maybeSingle();

      const merged = {
        bests: mergeBests(local.bests, cloudRow ? cloudRow.bests : null),
        daily_stats: mergeDailyStats(local.daily_stats, cloudRow ? cloudRow.daily_stats : null),
        mastery: mergeMastery(local.mastery, cloudRow ? cloudRow.mastery : null)
      };

      window.LANDLOCKED_BRIDGE.applyMergedProgress(merged);

      const { error: upErr } = await sb
        .from('user_progress')
        .upsert({
          user_id: currentUser.id,
          bests: merged.bests,
          daily_stats: merged.daily_stats,
          mastery: merged.mastery,
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' });

      if (statusEl) statusEl.textContent = upErr ? 'Sync paused' : 'Synced across devices';
      if (showFeedback && !upErr) toast('Progress synced to cloud!');
    } catch (e) {
      if (statusEl) statusEl.textContent = 'Offline';
    } finally {
      isSyncing = false;
    }
  }

  function scheduleSync() {
    if (!sb || !currentUser || !currentProfile) return;
    if (syncTimer) clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { syncProgressWithCloud(false); }, 1500);
  }

  async function submitDailyScoreIfEligible(resObj) {
    if (!sb || !currentUser || !currentProfile || !resObj) return { submitted: false };
    const todayMeta = getDateMetaForOffset(0);
    if (resObj.dateStr !== todayMeta.dateStr) return { submitted: false };
    const payload = {
      user_id: currentUser.id,
      daily_date: resObj.dateStr,
      daily_num: Number(resObj.dayNum) || todayMeta.dayNum,
      score: Math.max(0, Math.min(10, Number(resObj.score) || 0)),
      time_ms: Math.max(0, Math.min(3600000, Math.round(Number(resObj.elapsedMs) || 0))),
      streak: Math.max(0, Number(resObj.streak) || 1)
    };
    const { error } = await sb.from('daily_scores').insert(payload);
    if (!error) {
      toast('Score posted to Global Daily Leaderboard!');
      return { submitted: true };
    }
    // 23505 = already submitted today (expected if re-viewing result)
    if (error.code === '23505') return { submitted: true, duplicate: true };
    return { submitted: false, error };
  }

  function isBetterScore(scoreA, timeA, scoreB, timeB) {
    if (scoreA > scoreB) return true;
    if (scoreA === scoreB && timeA < timeB) return true;
    return false;
  }

  async function submitModeBest(rawModeKey, score, total, timeMs, silent) {
    if (!sb || !currentUser || !currentProfile) return;
    const modeKey = resolveAllTimeModeKey(rawModeKey);
    if (!modeKey || !ALLTIME_MODES[modeKey]) return;
    const sc = Math.max(0, Math.min(195, Math.round(Number(score) || 0)));
    const tot = Math.round(Number(total) || 195);
    const ms = Math.round(Number(timeMs) || 0);
    if (tot !== 195 || ms < 1000 || ms > 7200000 || sc <= 0) return;

    try {
      const { data: existing, error: selErr } = await sb
        .from('mode_scores')
        .select('score, time_ms')
        .eq('user_id', currentUser.id)
        .eq('mode_key', modeKey)
        .maybeSingle();
      if (selErr) return;

      if (!existing) {
        const { error: insErr } = await sb
          .from('mode_scores')
          .insert({
            user_id: currentUser.id,
            mode_key: modeKey,
            score: sc,
            total: 195,
            time_ms: ms
          });
        if (!insErr && !silent) toast('New personal best posted to All-Time Leaderboard!');
      } else if (isBetterScore(sc, ms, existing.score, existing.time_ms)) {
        const { error: updErr } = await sb
          .from('mode_scores')
          .update({
            score: sc,
            total: 195,
            time_ms: ms
          })
          .eq('user_id', currentUser.id)
          .eq('mode_key', modeKey);
        if (!updErr && !silent) toast('Updated your All-Time Leaderboard best!');
      }
    } catch (e) {}
  }

  async function syncAllLocalModeBestsToCloud() {
    if (!sb || !currentUser || !currentProfile || !window.LANDLOCKED_BRIDGE) return;
    const prog = window.LANDLOCKED_BRIDGE.getLocalProgress();
    const bests = (prog && prog.bests) || {};
    const localKeys = Object.keys(LOCAL_TO_ALLTIME_MODE);
    for (let i = 0; i < localKeys.length; i++) {
      const lk = localKeys[i];
      const rec = bests[lk];
      if (!rec) continue;
      const tot = rec.total || 195;
      if (tot === 195 && rec.score > 0 && rec.timeMs >= 1000) {
        await submitModeBest(lk, rec.score, 195, rec.timeMs, true);
      }
    }
  }

  function onModeBestSaved(modeKey, score, total, timeMs) {
    submitModeBest(modeKey, score, total, timeMs, false);
  }

  async function fetchModeLeaderboardRows(modeKey, limit) {
    if (!sb) return { rows: [], error: 'Offline' };
    const { data, error } = await sb
      .from('mode_scores')
      .select('user_id, score, total, time_ms, profiles(username, country_code)')
      .eq('mode_key', modeKey)
      .order('score', { ascending: false })
      .order('time_ms', { ascending: true })
      .limit(limit || 50);
    if (error) return { rows: [], error: error.message };
    return { rows: data || [], error: null };
  }

  function renderModeLeaderboardRowsHtml(rows) {
    if (!rows || !rows.length) {
      return '<div class="lb-empty">No scores posted for this mode yet. Finish a Full World (195) timed run while signed in to claim #1!</div>';
    }
    const myId = currentUser ? currentUser.id : null;
    return rows.map((r, idx) => {
      const rank = idx + 1;
      const prof = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
      const uname = prof && prof.username ? prof.username : 'Player';
      const flag = prof && prof.country_code ? isoToFlagHtml(prof.country_code) : '';
      const isMe = myId && r.user_id === myId;
      const rankClass = rank === 1 ? 'gold' : (rank === 2 ? 'silver' : (rank === 3 ? 'bronze' : ''));
      return (
        '<div class="lb-row' + (isMe ? ' is-me' : '') + '">' +
          '<span class="lb-rank ' + rankClass + '">#' + rank + '</span>' +
          '<span class="lb-player">' +
            (flag ? '<span class="lb-flag">' + flag + '</span>' : '') +
            '<span class="lb-name">' + escHtml(uname) + (isMe ? ' <em class="lb-you">(you)</em>' : '') + '</span>' +
          '</span>' +
          '<span class="lb-score">' + Number(r.score) + '/195</span>' +
          '<span class="lb-time">' + escHtml(formatTimeFallback(r.time_ms)) + '</span>' +
        '</div>'
      );
    }).join('');
  }

  async function fetchLeaderboardRows(dateStr, limit) {
    if (!sb) return { rows: [], error: 'Offline' };
    const { data, error } = await sb
      .from('daily_scores')
      .select('user_id, score, time_ms, streak, daily_date, profiles(username, country_code)')
      .eq('daily_date', dateStr)
      .order('score', { ascending: false })
      .order('time_ms', { ascending: true })
      .limit(limit || 50);
    if (error) return { rows: [], error: error.message };
    return { rows: data || [], error: null };
  }

  function renderLeaderboardRowsHtml(rows, maxShow) {
    if (!rows || !rows.length) {
      return '<div class="lb-empty">No scores posted for this day yet. Be the first on the board!</div>';
    }
    const sliced = maxShow ? rows.slice(0, maxShow) : rows;
    const myId = currentUser ? currentUser.id : null;
    let myIndex = -1;
    if (myId) myIndex = rows.findIndex(r => r.user_id === myId);

    const htmlRows = sliced.map((r, idx) => {
      const rank = idx + 1;
      const prof = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
      const uname = prof && prof.username ? prof.username : 'Player';
      const flag = prof && prof.country_code ? isoToFlagHtml(prof.country_code) : '';
      const isMe = myId && r.user_id === myId;
      const rankClass = rank === 1 ? 'gold' : (rank === 2 ? 'silver' : (rank === 3 ? 'bronze' : ''));
      const streakHtml = r.streak >= 2 ? '<span class="lb-streak" title="Daily streak">🔥' + Number(r.streak) + '</span>' : '';
      return (
        '<div class="lb-row' + (isMe ? ' is-me' : '') + '">' +
          '<span class="lb-rank ' + rankClass + '">#' + rank + '</span>' +
          '<span class="lb-player">' +
            (flag ? '<span class="lb-flag">' + flag + '</span>' : '') +
            '<span class="lb-name">' + escHtml(uname) + (isMe ? ' <em class="lb-you">(you)</em>' : '') + '</span>' +
            streakHtml +
          '</span>' +
          '<span class="lb-score">' + Number(r.score) + '/10</span>' +
          '<span class="lb-time">' + escHtml(formatTimeFallback(r.time_ms)) + '</span>' +
        '</div>'
      );
    });

    if (maxShow && myIndex >= maxShow) {
      const r = rows[myIndex];
      const prof = Array.isArray(r.profiles) ? r.profiles[0] : r.profiles;
      const uname = prof && prof.username ? prof.username : 'You';
      const flag = prof && prof.country_code ? isoToFlagHtml(prof.country_code) : '';
      htmlRows.push(
        '<div class="lb-divider">···</div>' +
        '<div class="lb-row is-me">' +
          '<span class="lb-rank">#' + (myIndex + 1) + '</span>' +
          '<span class="lb-player">' +
            (flag ? '<span class="lb-flag">' + flag + '</span>' : '') +
            '<span class="lb-name">' + escHtml(uname) + ' <em class="lb-you">(you)</em></span>' +
          '</span>' +
          '<span class="lb-score">' + Number(r.score) + '/10</span>' +
          '<span class="lb-time">' + escHtml(formatTimeFallback(r.time_ms)) + '</span>' +
        '</div>'
      );
    }

    return htmlRows.join('');
  }

  async function renderDailyResultBoard(resObj) {
    latestDailyResult = resObj || latestDailyResult;
    const wrap = document.getElementById('dailyLeaderboardWrap');
    const body = document.getElementById('dailyLbList');
    const cta = document.getElementById('dailyLbGuestCta');
    const sub = document.getElementById('dailyLbSub');
    if (!wrap || !body) return;

    if (!sb) {
      wrap.classList.add('hidden');
      return;
    }
    wrap.classList.remove('hidden');

    const dateStr = (latestDailyResult && latestDailyResult.dateStr) || getDateMetaForOffset(0).dateStr;
    const dayNum = (latestDailyResult && latestDailyResult.dayNum) || getDateMetaForOffset(0).dayNum;
    if (sub) sub.textContent = 'Daily #' + dayNum + ' · ' + dateStr;

    if (cta) {
      if (!currentUser) {
        cta.classList.remove('hidden');
        cta.innerHTML = '<span>Sign in to post your <strong>' + Number(latestDailyResult ? latestDailyResult.score : 0) + '/10</strong> to today\'s Global Leaderboard.</span><button type="button" class="primary lb-cta-btn" id="dailyLbSignInBtn">Sign In</button>';
        const btn = document.getElementById('dailyLbSignInBtn');
        if (btn) btn.onclick = () => openAuthModal('signup');
      } else if (!currentProfile) {
        cta.classList.remove('hidden');
        cta.innerHTML = '<span>Pick a username to post your score to the Global Leaderboard.</span><button type="button" class="primary lb-cta-btn" id="dailyLbSetupBtn">Set Username</button>';
        const btn = document.getElementById('dailyLbSetupBtn');
        if (btn) btn.onclick = () => openAuthModal();
      } else {
        cta.classList.add('hidden');
      }
    }

    body.innerHTML = '<div class="lb-loading">Loading global standings...</div>';
    const { rows, error } = await fetchLeaderboardRows(dateStr, 50);
    if (error) {
      body.innerHTML = '<div class="lb-empty">Could not load leaderboard right now.</div>';
      return;
    }
    body.innerHTML = renderLeaderboardRowsHtml(rows, 10);
  }

  async function loadFullLeaderboard() {
    const listEl = document.getElementById('lbModalList');
    const subEl = document.getElementById('lbModalSub');
    const titleEl = document.getElementById('lbModalTitle');
    const scopeDaily = document.getElementById('lbScopeDaily');
    const scopeAll = document.getElementById('lbScopeAllTime');
    const dailyCtrls = document.getElementById('lbDailyControls');
    const allCtrls = document.getElementById('lbAllTimeControls');
    const tabToday = document.getElementById('lbTabToday');
    const tabYest = document.getElementById('lbTabYesterday');
    if (!listEl) return;

    const isAll = lbScope === 'alltime';
    if (scopeDaily) scopeDaily.classList.toggle('active', !isAll);
    if (scopeAll) scopeAll.classList.toggle('active', isAll);
    if (dailyCtrls) dailyCtrls.classList.toggle('hidden', isAll);
    if (allCtrls) allCtrls.classList.toggle('hidden', !isAll);
    if (titleEl) titleEl.textContent = isAll ? 'All-Time Mode Leaderboards' : 'Global Daily Leaderboard';

    if (!sb) {
      listEl.innerHTML = '<div class="lb-empty">Connect to the internet to view Global Leaderboards.</div>';
      return;
    }

    if (isAll) {
      document.querySelectorAll('#lbAllTimeControls .lb-mode-pill').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-mode') === lbMode);
      });
      if (subEl) subEl.textContent = (ALLTIME_MODES[lbMode] || 'Full World') + ' · Top 50';
      listEl.innerHTML = '<div class="lb-loading">Loading standings...</div>';
      const { rows, error } = await fetchModeLeaderboardRows(lbMode, 50);
      if (error) {
        listEl.innerHTML = '<div class="lb-empty">Could not load leaderboard right now.</div>';
        return;
      }
      listEl.innerHTML = renderModeLeaderboardRowsHtml(rows);
      return;
    }

    if (tabToday) tabToday.classList.toggle('active', lbTab === 'today');
    if (tabYest) tabYest.classList.toggle('active', lbTab === 'yesterday');

    const meta = getDateMetaForOffset(lbTab === 'yesterday' ? -1 : 0);
    if (subEl) subEl.textContent = 'Daily #' + meta.dayNum + ' · ' + meta.dateStr + ' · Top 50';
    listEl.innerHTML = '<div class="lb-loading">Loading standings...</div>';
    const { rows, error } = await fetchLeaderboardRows(meta.dateStr, 50);
    if (error) {
      listEl.innerHTML = '<div class="lb-empty">Could not load leaderboard right now.</div>';
      return;
    }
    listEl.innerHTML = renderLeaderboardRowsHtml(rows, 50);
  }

  async function onDailyFinished(resObj) {
    latestDailyResult = resObj;
    if (currentUser && currentProfile) {
      await submitDailyScoreIfEligible(resObj);
      await syncProgressWithCloud(false);
      await syncAllLocalModeBestsToCloud();
    }
    await renderDailyResultBoard(resObj);
  }

  async function handleSignedInSession(user) {
    currentUser = user;
    currentProfile = await fetchProfile(user.id);
    if (!currentProfile) {
      await ensurePendingProfileCreated();
    }
    updateHeaderAccountBtn();
    if (!currentProfile) {
      const setupInput = document.getElementById('setupUsernameInput');
      if (setupInput && !setupInput.value) {
        const meta = user.user_metadata || {};
        const raw = (meta.preferred_username || meta.full_name || meta.name || (user.email ? user.email.split('@')[0] : '') || '');
        const cleaned = raw.replace(/[^A-Za-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 18);
        if (cleaned.length >= 3) setupInput.value = cleaned;
      }
      openAuthModal();
      setAuthMessage('Welcome! Pick a username for the Global Leaderboards.', 'info');
      return;
    }
    if (currentProfile) {
      await syncProgressWithCloud(false);
      await syncAllLocalModeBestsToCloud();
      // If user already completed today's Daily Challenge locally, post it!
      if (window.LANDLOCKED_BRIDGE) {
        const prog = window.LANDLOCKED_BRIDGE.getLocalProgress();
        const ds = prog && prog.daily_stats;
        const todayMeta = getDateMetaForOffset(0);
        if (ds && ds.lastDate === todayMeta.dateStr && ds.lastResult) {
          await submitDailyScoreIfEligible(ds.lastResult);
        }
      }
      if (latestDailyResult) {
        renderDailyResultBoard(latestDailyResult);
      }
    }
  }

  function wireDomEvents() {
    const accountBtn = document.getElementById('accountBtn');
    if (accountBtn) accountBtn.addEventListener('click', () => openAuthModal());

    const lbBtn = document.getElementById('leaderboardBtn');
    if (lbBtn) lbBtn.addEventListener('click', () => openLeaderboardModal('today'));

    const closeAuth = document.getElementById('closeAuthModalBtn');
    if (closeAuth) closeAuth.addEventListener('click', closeAuthModal);

    const authBackdrop = document.getElementById('authModal');
    if (authBackdrop) authBackdrop.addEventListener('click', (e) => { if (e.target === authBackdrop) closeAuthModal(); });

    const closeLb = document.getElementById('closeLbModalBtn');
    if (closeLb) closeLb.addEventListener('click', closeLeaderboardModal);

    const lbBackdrop = document.getElementById('leaderboardModal');
    if (lbBackdrop) lbBackdrop.addEventListener('click', (e) => { if (e.target === lbBackdrop) closeLeaderboardModal(); });

    const dailyFullLbBtn = document.getElementById('dailyLbFullBtn');
    if (dailyFullLbBtn) dailyFullLbBtn.addEventListener('click', () => openLeaderboardModal('today'));

    const scopeDaily = document.getElementById('lbScopeDaily');
    const scopeAll = document.getElementById('lbScopeAllTime');
    if (scopeDaily) scopeDaily.addEventListener('click', () => { lbScope = 'daily'; loadFullLeaderboard(); });
    if (scopeAll) scopeAll.addEventListener('click', () => { lbScope = 'alltime'; loadFullLeaderboard(); });

    document.querySelectorAll('#lbAllTimeControls .lb-mode-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const m = btn.getAttribute('data-mode');
        if (m && ALLTIME_MODES[m]) {
          lbMode = m;
          lbScope = 'alltime';
          loadFullLeaderboard();
        }
      });
    });

    const tabToday = document.getElementById('lbTabToday');
    const tabYest = document.getElementById('lbTabYesterday');
    const lbRefresh = document.getElementById('lbRefreshBtn');
    if (tabToday) tabToday.addEventListener('click', () => { lbTab = 'today'; loadFullLeaderboard(); });
    if (tabYest) tabYest.addEventListener('click', () => { lbTab = 'yesterday'; loadFullLeaderboard(); });
    if (lbRefresh) lbRefresh.addEventListener('click', () => loadFullLeaderboard());

    const GOOGLE_CLIENT_ID = '413271618044-0p31lj5ke7k4gkmgcbdnmknqvijl7v0b.apps.googleusercontent.com';
    const googleBtn = document.getElementById('googleSignInBtn');
    const googleGsiWrap = document.getElementById('googleGsiWrap');
    let gsiRawNonce = null;
    let gsiInitialized = false;

    async function buildGoogleNonce() {
      const bytes = new Uint8Array(32);
      crypto.getRandomValues(bytes);
      const raw = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
      const hashed = Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, '0')).join('');
      return { raw, hashed };
    }

    async function handleGoogleCredential(response) {
      if (!sb) { setAuthMessage('Cloud service is offline. Try again in a moment.', 'error'); return; }
      if (!response || !response.credential) {
        setAuthMessage('Google sign-in was cancelled.', 'error');
        return;
      }
      setAuthMessage('Signing in with Google...', 'info');
      const { error } = await sb.auth.signInWithIdToken({
        provider: 'google',
        token: response.credential,
        nonce: gsiRawNonce || undefined
      });
      if (error) {
        setAuthMessage(error.message || 'Could not complete Google sign-in.', 'error');
        gsiInitialized = false;
        initGoogleGsiButton();
        return;
      }
      setAuthMessage('Signed in!', 'success');
      gsiInitialized = false;
      setTimeout(() => {
        const m = document.getElementById('authModal');
        if (m) m.classList.remove('open');
      }, 450);
    }

    async function initGoogleGsiButton(attempt = 0) {
      if (gsiInitialized || !googleGsiWrap) return;
      if (!window.google || !window.google.accounts || !window.google.accounts.id) {
        if (attempt < 20) setTimeout(() => initGoogleGsiButton(attempt + 1), 300);
        return;
      }
      try {
        const { raw, hashed } = await buildGoogleNonce();
        gsiRawNonce = raw;
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleCredential,
          nonce: hashed,
          ux_mode: 'popup',
          itp_support: true
        });
        googleGsiWrap.innerHTML = '';
        const btnWidth = Math.min(340, Math.max(240, (googleGsiWrap.parentElement?.clientWidth || 320)));
        window.google.accounts.id.renderButton(googleGsiWrap, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'pill',
          width: btnWidth
        });
        googleGsiWrap.classList.remove('hidden');
        if (googleBtn) googleBtn.classList.add('hidden');
        gsiInitialized = true;
      } catch (e) {
        // Fallback button remains visible
      }
    }

    initGoogleGsiButton();

    if (googleBtn) {
      googleBtn.addEventListener('click', async () => {
        if (!sb) { setAuthMessage('Cloud service is offline. Try again in a moment.', 'error'); return; }
        googleBtn.disabled = true;
        setAuthMessage('Redirecting to Google...', 'info');
        const { error } = await sb.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: window.location.origin + '/' }
        });
        if (error) {
          googleBtn.disabled = false;
          setAuthMessage(error.message || 'Could not start Google sign-in.', 'error');
        }
      });
    }

    const tabSignin = document.getElementById('authTabSignin');
    const tabSignup = document.getElementById('authTabSignup');
    if (tabSignin) tabSignin.addEventListener('click', () => { authMode = 'signin'; renderAuthModalState(); });
    if (tabSignup) tabSignup.addEventListener('click', () => { authMode = 'signup'; renderAuthModalState(); });

    // Sign In / Sign Up form
    const authForm = document.getElementById('authForm');
    if (authForm) {
      authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!sb) { setAuthMessage('Cloud service is offline. Try again in a moment.', 'error'); return; }
        const email = (document.getElementById('authEmailInput').value || '').trim();
        const password = document.getElementById('authPasswordInput').value || '';
        const submitBtn = document.getElementById('authSubmitBtn');

        if (!email || !password) {
          setAuthMessage('Please enter your email and password.', 'error');
          return;
        }
        if (password.length < 6) {
          setAuthMessage('Password must be at least 6 characters.', 'error');
          return;
        }

        if (authMode === 'signup') {
          const uCheck = validateUsername(document.getElementById('authUsernameInput').value);
          if (!uCheck.ok) { setAuthMessage(uCheck.error, 'error'); return; }
          const cc = (document.getElementById('authCountryInput').value || '').trim().toUpperCase() || null;

          submitBtn.disabled = true;
          setAuthMessage('Creating account...', 'info');

          try {
            localStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify({ username: uCheck.value, country_code: cc }));
          } catch (err) {}

          const { data, error } = await sb.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: window.location.origin + '/' }
          });
          submitBtn.disabled = false;

          if (error) {
            setAuthMessage(error.message || 'Could not create account.', 'error');
            return;
          }

          if (data && data.session && data.user) {
            // Instant sign-in (Confirm email is OFF)
            const { data: profData, error: profErr } = await sb
              .from('profiles')
              .insert({ id: data.user.id, username: uCheck.value, country_code: cc })
              .select('id, username, country_code')
              .single();
            if (profErr) {
              currentUser = data.user;
              currentProfile = null;
              updateHeaderAccountBtn();
              renderAuthModalState();
              setAuthMessage(profErr.code === '23505' ? 'Account created! That username is taken—pick another below.' : (profErr.message || 'Choose a username below.'), 'error');
              return;
            }
            try { localStorage.removeItem(PENDING_PROFILE_KEY); } catch (err) {}
            currentUser = data.user;
            currentProfile = profData;
            updateHeaderAccountBtn();
            await handleSignedInSession(data.user);
            closeAuthModal();
            toast('Welcome to Landlocked, ' + profData.username + '!');
          } else {
            setAuthMessage('Check your inbox to confirm your email, then come back and sign in!', 'success');
          }
        } else {
          submitBtn.disabled = true;
          setAuthMessage('Signing in...', 'info');
          const { data, error } = await sb.auth.signInWithPassword({ email, password });
          submitBtn.disabled = false;
          if (error) {
            setAuthMessage(error.message || 'Invalid email or password.', 'error');
            return;
          }
          if (data && data.user) {
            await handleSignedInSession(data.user);
            if (!currentProfile) {
              renderAuthModalState();
              setAuthMessage('Almost done—pick a username for the leaderboard.', 'info');
            } else {
              closeAuthModal();
              toast('Signed in as ' + currentProfile.username + '!');
            }
          }
        }
      });
    }

    // Username Setup form (if signed in without a profile row yet)
    const setupForm = document.getElementById('setupProfileForm');
    if (setupForm) {
      setupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!sb || !currentUser) return;
        const uCheck = validateUsername(document.getElementById('setupUsernameInput').value);
        if (!uCheck.ok) { setAuthMessage(uCheck.error, 'error'); return; }
        const cc = (document.getElementById('setupCountryInput').value || '').trim().toUpperCase() || null;
        const btn = document.getElementById('setupSaveBtn');
        btn.disabled = true;
        setAuthMessage('Saving profile...', 'info');
        const { data, error } = await sb
          .from('profiles')
          .insert({ id: currentUser.id, username: uCheck.value, country_code: cc })
          .select('id, username, country_code')
          .single();
        btn.disabled = false;
        if (error) {
          setAuthMessage(error.code === '23505' ? 'That username is already taken—try another!' : (error.message || 'Could not save username.'), 'error');
          return;
        }
        try { localStorage.removeItem(PENDING_PROFILE_KEY); } catch (err) {}
        currentProfile = data;
        updateHeaderAccountBtn();
        await handleSignedInSession(currentUser);
        closeAuthModal();
        toast('Profile ready! Welcome, ' + data.username + '!');
      });
    }

    // Edit Profile form
    const editForm = document.getElementById('editProfileForm');
    if (editForm) {
      editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!sb || !currentUser || !currentProfile) return;
        const uCheck = validateUsername(document.getElementById('profileUsernameInput').value);
        if (!uCheck.ok) { setAuthMessage(uCheck.error, 'error'); return; }
        const cc = (document.getElementById('profileCountryInput').value || '').trim().toUpperCase() || null;
        const btn = document.getElementById('profileSaveBtn');
        btn.disabled = true;
        setAuthMessage('Updating profile...', 'info');
        const { data, error } = await sb
          .from('profiles')
          .update({ username: uCheck.value, country_code: cc, updated_at: new Date().toISOString() })
          .eq('id', currentUser.id)
          .select('id, username, country_code')
          .single();
        btn.disabled = false;
        if (error) {
          setAuthMessage(error.code === '23505' ? 'That username is already taken.' : (error.message || 'Could not update profile.'), 'error');
          return;
        }
        currentProfile = data;
        updateHeaderAccountBtn();
        renderAuthModalState();
        setAuthMessage('Profile updated!', 'success');
        if (latestDailyResult) renderDailyResultBoard(latestDailyResult);
      });
    }

    const syncNowBtn = document.getElementById('profileSyncNowBtn');
    if (syncNowBtn) syncNowBtn.addEventListener('click', () => syncProgressWithCloud(true));

    const signOutBtn = document.getElementById('profileSignOutBtn');
    if (signOutBtn) {
      signOutBtn.addEventListener('click', async () => {
        if (!sb) return;
        await sb.auth.signOut();
        currentUser = null;
        currentProfile = null;
        updateHeaderAccountBtn();
        closeAuthModal();
        if (latestDailyResult) renderDailyResultBoard(latestDailyResult);
        toast('Signed out');
      });
    }
  }

  function setBugMsg(msg, type) {
    const el = document.getElementById('bugMsg');
    if (!el) return;
    if (!msg) {
      el.textContent = '';
      el.className = 'auth-msg hidden';
      return;
    }
    el.textContent = msg;
    el.className = 'auth-msg ' + (type || 'info');
  }

  function detectActiveScreen() {
    const views = [
      ['homeView', 'Home'],
      ['dailyView', 'Daily Challenge'],
      ['mapGameView', 'Country Blitz'],
      ['cardGameView', 'Card Quiz (Flag/Capital/Outline)'],
      ['pinGameView', 'Pin It'],
      ['directoryView', 'Countries List'],
      ['flashcardsView', 'Flashcards'],
      ['globeView', '3D Globe'],
      ['masteryView', 'Mastery Map']
    ];
    for (let i = 0; i < views.length; i++) {
      const el = document.getElementById(views[i][0]);
      if (el && !el.classList.contains('hidden')) return views[i][1];
    }
    return 'Unknown';
  }

  function openBugModal() {
    setBugMsg('', '');
    const modal = document.getElementById('bugReportModal');
    if (modal) modal.classList.add('visible');
  }

  function closeBugModal() {
    const modal = document.getElementById('bugReportModal');
    if (modal) modal.classList.remove('visible');
  }

  function wireBugReportEvents() {
    const btn = document.getElementById('bugReportBtn');
    const closeBtn = document.getElementById('closeBugModalBtn');
    const backdrop = document.getElementById('bugReportModal');
    const form = document.getElementById('bugReportForm');

    if (btn) btn.addEventListener('click', openBugModal);
    if (closeBtn) closeBtn.addEventListener('click', closeBugModal);
    if (backdrop) backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeBugModal(); });

    document.querySelectorAll('#bugCatRow .lb-mode-pill').forEach(pill => {
      pill.addEventListener('click', () => {
        bugCategory = pill.getAttribute('data-cat') || 'Bug';
        document.querySelectorAll('#bugCatRow .lb-mode-pill').forEach(p => {
          p.classList.toggle('active', p === pill);
        });
      });
    });

    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const bot = document.getElementById('bugBotcheck');
        if (bot && bot.checked) return;

        const msgInput = document.getElementById('bugMessageInput');
        const emailInput = document.getElementById('bugEmailInput');
        const submitBtn = document.getElementById('bugSubmitBtn');
        const text = (msgInput ? msgInput.value : '').trim();
        const replyEmail = (emailInput ? emailInput.value : '').trim();

        if (!text) {
          setBugMsg('Please type a short description before sending.', 'error');
          return;
        }

        if (submitBtn) submitBtn.disabled = true;
        setBugMsg('Sending report...', 'info');

        try {
          const payload = {
            access_key: WEB3FORMS_ACCESS_KEY,
            subject: '[Landlocked ' + bugCategory + '] New player report',
            from_name: 'Landlocked App',
            category: bugCategory,
            message: text,
            reply_to_email: replyEmail || 'Not provided',
            player: currentProfile ? ('@' + currentProfile.username) : 'Guest',
            active_screen: detectActiveScreen(),
            viewport: window.innerWidth + 'x' + window.innerHeight,
            app_version: 'v43',
            user_agent: navigator.userAgent
          };
          if (replyEmail) payload.replyto = replyEmail;

          const resp = await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json'
            },
            body: JSON.stringify(payload)
          });
          const data = await resp.json().catch(() => ({}));
          if (resp.ok && data && data.success) {
            setBugMsg('Thanks! Your report has been sent.', 'success');
            if (msgInput) msgInput.value = '';
            toast('Bug report sent — thank you!');
            setTimeout(() => { closeBugModal(); }, 1100);
          } else {
            setBugMsg((data && data.message) || 'Could not send report. Please try again.', 'error');
          }
        } catch (err) {
          setBugMsg('Network error — check your connection and try again.', 'error');
        } finally {
          if (submitBtn) submitBtn.disabled = false;
        }
      });
    }
  }

  async function initCloud() {
    wireDomEvents();
    wireBugReportEvents();
    if (!window.supabase || typeof window.supabase.createClient !== 'function') {
      return;
    }
    try {
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
    } catch (e) {
      return;
    }

    const { data: { session } } = await sb.auth.getSession();
    if (session && session.user) {
      await handleSignedInSession(session.user);
    } else {
      updateHeaderAccountBtn();
    }

    sb.auth.onAuthStateChange(async (event, sessionObj) => {
      if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && sessionObj && sessionObj.user) {
        if (!currentUser || currentUser.id !== sessionObj.user.id) {
          await handleSignedInSession(sessionObj.user);
        }
      } else if (event === 'SIGNED_OUT') {
        currentUser = null;
        currentProfile = null;
        updateHeaderAccountBtn();
      }
    });
  }

  window.LANDLOCKED_CLOUD = {
    scheduleSync,
    onDailyFinished,
    onModeBestSaved,
    renderDailyResultBoard,
    openAuthModal,
    openLeaderboardModal
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCloud);
  } else {
    initCloud();
  }
})();
