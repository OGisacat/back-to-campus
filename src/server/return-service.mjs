import { arrivals } from './visits-service.mjs';
import { publicOrigin } from '../shared/school-address.cjs';
import { VIDEO_BYTES } from '../shared/feedback-video.mjs';
import { attachment, mediaForm } from './feedback-media.mjs';
// Server entry point. Bundled for Makers functions only, never imported by app.js.
import { createHash } from 'node:crypto';
import {
  MAX_MESSAGE,
  feedbackEmail,
  PHOTO_BYTES,
  validYear,
  validClass,
  validTrim,
  subjects,
  validSubjects,
  validNumber,
  validPose,
  normalizeNumber,
  trimNames,
  viewLink,
} from '../shared/return-data.mjs';
const SUBJECT_FIELD = '最喜欢的课';
const COLUMNS = ['登记编号', '登记状态', '毕业届别', '班号', '袖标颜色', '当年学号', SUBJECT_FIELD];
const subjectKeys = new Map(Object.entries(subjects).map(([key,[name]])=>[name,key]));
const subjectField = {
  field_name: SUBJECT_FIELD, type: 4,
  property: { options: [...subjectKeys.keys()].map(name=>({name})) },
};
const BOARD_MS = 24_000;
const ROTATE_AT = 19_800;
const FAMILIES = {
  alumni: { name: '返校登记', fields: ['毕业班级', ...COLUMNS], key: '登记编号' },
  feedback: {
    name: '漫游反馈',
    fields: ['反馈内容', '反馈附件', '所在位置', '回到现场', '处理进度', '反馈编号', '邮箱'],
    key: '反馈编号',
  },
};
const FORMULA = /^[=+@\-\t\r]/;
const sha = (text) => createHash('sha256').update(text).digest('hex');
const tokenPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const isObject = (o) => o != null && typeof o === 'object' && !Array.isArray(o);
const keysOnly = (o, keys) => isObject(o) && Object.keys(o).every((k) => keys.includes(k));
const fieldText = (v) =>
  (Array.isArray(v)
    ? v.map((t) => (typeof t === 'string' ? t : t?.text || '')).join('')
    : String(v ?? '')
  ).trim();
function fail(error, status = 400) {
  throw Object.assign(new Error(error), { publicCode: error, status });
}
function respond(data, status = 200, shared = null) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control':
        shared === null
          ? 'no-store, private, max-age=0'
          : 'public, max-age=0, s-maxage=' + shared + ', must-revalidate',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
      ...(status === 429 ? { 'Retry-After': '60' } : {}),
    },
  });
}
function plain(value, limit, oneLine = false) {
  if (typeof value !== 'string' || value.length > limit) fail('invalid');
  const text = value.replace(/\r\n?/g, '\n').trim();
  if (
    !text ||
    /[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(text) ||
    (oneLine && /[\n\t]/.test(text))
  )
    fail('invalid');
  // Preserve literal text if the private sheet is later exported to a spreadsheet.
  return FORMULA.test(text.normalize('NFKC')) ? "'" + text : text;
}
function sceneData(scene) {
  if (scene == null) return {};
  if (
    !keysOnly(scene, [
      'label',
      'tour',
      'pose',
      'night',
      'afterDark',
      'plain',
      'empty',
      'later',
      'modernCourt',
      'green',
      'uniform',
      'seat',
      'board',
    ])
  )
    fail('invalid');
  if (scene.tour !== undefined) {
    if (
      typeof scene.tour !== 'string' ||
      !/^[a-z]{2,30}$/.test(scene.tour) ||
      !keysOnly(scene, ['tour', 'label'])
    )
      fail('invalid');
  } else {
    if (!validPose(scene.pose)) fail('invalid');
    if (scene.uniform !== undefined && !['mix', 'yellow', 'orange', 'blue', 'black'].includes(scene.uniform))
      fail('invalid');
    if (scene.seat !== undefined && (typeof scene.seat !== 'string' || !/^[1-8]-(10|[1-9])$/.test(scene.seat)))
      fail('invalid');
    for (const key of ['night', 'afterDark', 'plain', 'empty', 'later', 'modernCourt', 'green', 'board'])
      if (key in scene && typeof scene[key] !== 'boolean') fail('invalid');
  }
  const label = plain(scene.label, 96, true);
  if (/[<>\u0000-\u001f]|:\/\//.test(label)) fail('invalid');
  return { 所在位置: label, 回到现场: viewLink(scene) };
}
function normalize(input, mediaKind = '') {
  if (!isObject(input)) fail('invalid');
  if (input.action === 'feedback') {
    if (
      !keysOnly(input, ['action', 'id', 'message', 'scene', 'email', ...(mediaKind ? ['media'] : [])]) ||
      typeof input.id !== 'string' ||
      !tokenPattern.test(input.id)
    )
      fail('invalid');
    const email = feedbackEmail(input.email);
    if (email === null) fail('invalid');
    return {
      action: 'feedback',
      id: input.id,
      ...(mediaKind ? { file: attachment(input.media, input.id, fail, mediaKind) } : {}),
      fields: {
        反馈内容: plain(input.message, MAX_MESSAGE),
        ...(email ? { 邮箱: plain(email, 254, true) } : {}),
        ...sceneData(input.scene),
        处理进度: '待查看',
        反馈编号: input.id,
      },
    };
  }
  if (mediaKind) fail('invalid');
  if (typeof input.key !== 'string' || !/^[0-9a-f]{64}$/.test(input.key)) fail('invalid');
  const digest = sha('yuss-return-v1:' + input.key);
  const id = 'r_' + digest;
  const common = { id, action: input.action };
  if (input.action === 'withdraw' && keysOnly(input, ['action', 'key']))
    return {
      ...common,
      fields: {
        毕业班级: '已撤回',
        毕业届别: null,
        班号: null,
        袖标颜色: null,
        当年学号: null,
        [SUBJECT_FIELD]: null,
        登记状态: '已撤回',
        登记编号: id,
      },
    };
  if (input.action !== 'register' || !keysOnly(input, ['action', 'key', 'year', 'classNo', 'trim', 'student', 'subjects']))
    fail('invalid');
  const { year, classNo, trim, student } = input;
  // Older cards do not send this field. Preserve their existing choices
  // on edit and treat an explicit empty list as removal of all choices.
  const picks = input.subjects;
  if (picks !== undefined && !validSubjects(picks)) fail('invalid');
  // null keeps the existing value on an edit. An empty string clears it.
  if (!validYear(year) || !validClass(classNo) || !validTrim(trim) || (student !== null && !validNumber(student)))
    fail('invalid');
  const number = normalizeNumber(student ?? '');
  if (number.startsWith('-') || number.endsWith('-') || number.includes('--')) fail('invalid');
  return {
    ...common,
    fields: {
      毕业班级: year + ' 届 ' + classNo + ' 班',
      毕业届别: year + '届',
      班号: classNo + '班',
      袖标颜色: trimNames[trim] || '未选择',
      ...(picks === undefined ? {} : { [SUBJECT_FIELD]: picks.length ? picks.map(k=>subjects[k][0]) : null }),
      ...(student === null ? {} : { 当年学号: number || null }),
      登记状态: '已登记',
      登记编号: id,
    },
  };
}
// Stable idempotency ID for the first write. Updates locate the row by the
// irreversible random browser receipt, never by a student number or real name.
function requestId(id) {
  if (tokenPattern.test(id)) return id;
  const a = sha('create:' + id);
  return [a.slice(0, 8), a.slice(8, 12), '4' + a.slice(13, 16), '8' + a.slice(17, 20), a.slice(20, 32)].join('-');
}
// Feishu supplies timestamps even when the original display columns have
// been hidden, converted to computed fields, renamed, or removed.
function modified(row) {
  const value = Number(row.last_modified_time ?? row.created_time);
  return Number.isFinite(value) && value > 0 ? value : 0;
}
function latest(rows) {
  const map = new Map();
  for (const row of rows) {
    const id = fieldText(row.fields?.登记编号);
    if (!/^r_[0-9a-f]{64}$/.test(id)) continue;
    const prev = map.get(id);
    if (!prev || modified(prev) <= modified(row)) map.set(id, row);
  }
  return map;
}
// Rankings only contain integers and known colour and subject keys. Individual
// records, reference IDs, feedback, and numbers never leave this function.
export function summarize(rows) {
  const counts = { classes: new Map(), years: new Map(), colors: new Map(), subjects: new Map() };
  let subjectTotal = 0;
  const inc = (map, key) => map.set(key, (map.get(key) || 0) + 1);
  const registered = new Set();
  // Same class, graduation year and non-empty student number count once,
  // even if the alumnus has checked in from two different devices.
  const selected = [...latest(rows)].sort((a, b) => modified(b[1]) - modified(a[1]));
  for (const [id, { fields: f }] of selected) {
    if (fieldText(f.登记状态) !== '已登记') continue;
    const year = Number(fieldText(f.毕业届别).replace(/届$/, '')),
      classNo = Number(fieldText(f.班号).replace(/班$/, ''));
    if (!validYear(year) || !validClass(classNo)) continue;
    const student = normalizeNumber(fieldText(f.当年学号));
    const identity = student && validNumber(student) ? sha([year, classNo, student].join(':')) : id;
    if (registered.has(identity)) continue;
    registered.add(identity);
    const trim = Object.keys(trimNames).find((k) => trimNames[k] === fieldText(f.袖标颜色));
    if (trim) inc(counts.colors, trim);
    const selections = f[SUBJECT_FIELD];
    if (Array.isArray(selections)) {
      const picked = new Set(selections.map(name => subjectKeys.get(name)).filter(Boolean));
      if (picked.size) subjectTotal++;
      for (const key of picked) inc(counts.subjects,key);
    }
    inc(counts.years, year);
    inc(counts.classes, year * 100 + classNo);
  }
  const top = (map, shape) => {
    let last = 0,
      rank = 0;
    return [...map]
      .sort(
        ([a, x], [b, y]) =>
          y - x || (typeof a === 'number' ? Math.floor(b / 100) - Math.floor(a / 100) || a - b : 0),
      )
      .map(([k, n], i) => {
        if (n !== last) {
          rank = i + 1;
          last = n;
        }
        return { ...shape(k), count: n, rank };
      });
  };
  return {
    total: registered.size,
    classes: top(counts.classes, (k) => ({ year: Math.floor(k / 100), classNo: k % 100 })),
    years: top(counts.years, (year) => ({ year })),
    colors: top(counts.colors, (trim) => ({ trim })),
    subjectTotal,
    subjects: top(counts.subjects, subject => ({ subject })),
    asOf: Date.now(),
  };
}

function credentials(env) {
  let config;
  try {
    config = JSON.parse(env.YUSS_FEISHU);
  } catch {
    fail('offline', 503);
  }
  const secret = env.YUSS_FEISHU_SECRET?.trim();
  if (
    !secret ||
    !config ||
    !/^cli_[A-Za-z0-9]+$/.test(config.appId) ||
    !/^[A-Za-z0-9]{12,72}$/.test(config.base) ||
    ![config.feedback, config.alumni].every((id) => /^tbl[A-Za-z0-9]{6,50}$/.test(id)) ||
    config.feedback === config.alumni
  )
    fail('offline', 503);
  return { ...config, secret };
}
const root = 'https://open.feishu.cn/open-apis/';
function feishu(config, send) {
  let token = null,
    tokenRequest = null;
  const tables = 'bitable/v1/apps/' + config.base + '/tables';
  const records = (table) => tables + '/' + table + '/records';
  async function call(path, body, method = 'POST', auth = '', signal) {
    const form = body instanceof FormData;
    const res = await send(root + path, {
      method,
      body: form ? body : JSON.stringify(body),
      redirect: 'error',
      signal,
      headers: {
        ...(!form ? { 'Content-Type': 'application/json; charset=utf-8' } : {}),
        ...(auth ? { Authorization: 'Bearer ' + auth } : {}),
      },
    });
    const reply = await res.json().catch(() => ({}));
    if (!res.ok || reply.code !== 0) {
      if (auth && [99991661, 99991663, 99991668].includes(reply.code)) token = null;
      // Only these two schema states are recoverable. Never surface
      // the table name or upstream response to the caller.
      if (auth && (reply.code===1254045 || reply.code===1254014))
        throw Object.assign(new Error('upstream'),{publicCode:'upstream',status:502,fieldCode:reply.code});
      // No input, API response bodies, URLs, record fields or secrets in logs.
      console.warn('[homecoming] upstream response', method, res.status, Number(reply.code) || 0);
      if (res.status === 429 || [99991400, 1254290, 1254291].includes(reply.code)) fail('busy', 429);
      fail('upstream', 502);
    }
    return reply;
  }
  async function accessToken() {
    if (token?.expiry > Date.now()) return token.value;
    if (!tokenRequest)
      tokenRequest = call(
        'auth/v3/tenant_access_token/internal',
        { app_id: config.appId, app_secret: config.secret },
        'POST',
        '',
        AbortSignal.timeout(5500),
      )
        .then((data) => {
          if (!data.tenant_access_token) fail('upstream', 502);
          token = {
            value: data.tenant_access_token,
            expiry: Date.now() + Math.max(1, Number(data.expire || 600) - 120) * 1000,
          };
          return token.value;
        })
        .finally(() => (tokenRequest = null));
    return tokenRequest;
  }
  async function request(path, body, method, deadline) {
    const auth = await accessToken();
    if (deadline <= Date.now()) fail('timeout', 504);
    const reply = await call(
      path,
      body,
      method,
      auth,
      AbortSignal.timeout(Math.min(body instanceof FormData ? 14800 : 8200, deadline - Date.now())),
    );
    return reply.data || {};
  }
  async function search(table, fields, key, v, deadline = Date.now() + 22400) {
    const query = { field_names: fields, automatic_fields: fields.includes('登记编号') };
    if (key) query.filter = { conjunction: 'and', conditions: [{ field_name: key, operator: 'is', value: [v] }] };
    let cursor = '',
      items = [];
    const seen = new Set();
    do {
      const suffix = '/search?page_size=500' + (cursor ? '&page_token=' + encodeURIComponent(cursor) : '');
      let page;
      try {
        page = await request(records(table) + suffix, query, 'POST', deadline);
      } catch (error) {
        // Reads never create fields. Old tables may have no preferences yet.
        if (error.fieldCode!==1254045 || !fields.includes(SUBJECT_FIELD)) throw error;
        return search(table, fields.filter(k=>k!==SUBJECT_FIELD), key, v, deadline);
      }
      if (!Array.isArray(page.items) && page.total !== 0) fail('upstream', 502);
      // Keep only the time we need for ordering. Discard creator/editor metadata.
      for (const row of page.items || []) {
        items.push({ record_id: row.record_id, fields: row.fields, table, last_modified_time: modified(row) });
      }
      if (!page.has_more) break;
      cursor = page.page_token;
      if (!cursor || seen.has(cursor) || seen.size >= 80) fail('upstream', 502);
      seen.add(cursor);
    } while (cursor);
    return items;
  }
  // Upgrade only the target roster on the first registration that needs
  // the column. Concurrent cold starts may race to add the same field.
  // A failed write is never reported as a successful vote.
  async function saveFields(table, suffix, fields, method, deadline) {
    const save = values => request(records(table)+suffix, {fields:values}, method, deadline);
    try { return await save(fields); }
    catch (error) {
      if (error.fieldCode!==1254045 || !Object.hasOwn(fields,SUBJECT_FIELD)) throw error;
      if (fields[SUBJECT_FIELD] === null) {
        const legacy = {...fields};
        delete legacy[SUBJECT_FIELD];
        return save(legacy);
      }
      try {
        await request(tables+'/'+table+'/fields', subjectField, 'POST', deadline);
      } catch (e) {
        if (e.fieldCode!==1254014) throw e;
      }
      return save(fields);
    }
  }
  async function create(table, id, fields, deadline) {
    const data = await saveFields(
      table, '?client_token=' + requestId(id),
      Object.fromEntries(Object.entries(fields).filter(([, v]) => v != null)), 'POST', deadline,
    );
    if (!data.record?.record_id) fail('upstream', 502);
  }
  async function replace(row, fields, deadline) {
    if (!/^rec[A-Za-z0-9_-]+$/.test(row.record_id)) fail('upstream', 502);
    const data = await saveFields(row.table, '/' + row.record_id, fields, 'PUT', deadline);
    if (data.record?.record_id !== row.record_id) fail('upstream', 502);
  }
  // Only server-configured roots and their dedicated, consecutively
  // numbered siblings are eligible. A missing partition must never be
  // interpreted as an empty result for a withdrawal or a board.
  async function discover(kind, deadline) {
    const rootId = config[kind];
    const prefix = FAMILIES[kind].name + '_' + rootId + '_';
    const result = new Map([[1, rootId]]);
    let cursor = '';
    const seen = new Set();
    do {
      const data = await request(
        tables + '?page_size=100' + (cursor ? '&page_token=' + encodeURIComponent(cursor) : ''),
        undefined,
        'GET',
        deadline,
      );
      if (!Array.isArray(data.items)) fail('upstream', 502);
      for (const row of data.items) {
        if (!row.name?.startsWith(prefix)) continue;
        const suffix = row.name.slice(prefix.length);
        if (!/^[0-9]{3,6}$/.test(suffix)) continue;
        const ordinal = Number(suffix);
        if (
          ordinal < 2 ||
          result.has(ordinal) ||
          !/^tbl[A-Za-z0-9]{6,50}$/.test(row.table_id) ||
          row.table_id === config.alumni ||
          row.table_id === config.feedback
        )
          fail('upstream', 502);
        result.set(ordinal, row.table_id);
      }
      if (!data.has_more) break;
      cursor = data.page_token;
      if (!cursor || seen.has(cursor)) fail('upstream', 502);
      seen.add(cursor);
    } while (cursor);
    const ids = Array.from({ length: result.size }, (_, i) => result.get(i + 1));
    if (ids.some((id) => !id) || new Set(ids).size !== ids.length) fail('upstream', 502);
    return ids;
  }
  async function size(table, kind, deadline) {
    const data = await request(
      records(table) + '/search?page_size=1',
      { field_names: [FAMILIES[kind].key], automatic_fields: false },
      'POST',
      deadline,
    );
    if (!Number.isSafeInteger(data.total) || data.total < 0) fail('upstream', 502);
    return data.total;
  }
  async function partitions(kind, deadline) {
    // Roots are append-only. Withdrawals clear fields in place. Ordinary
    // deployments need no table-management scope until the first rollover.
    if ((await size(config[kind], kind, deadline)) < ROTATE_AT) return [config[kind]];
    return discover(kind, deadline);
  }
  async function nextTable(kind, ids, deadline) {
    const family = FAMILIES[kind];
    const name = family.name + '_' + config[kind] + '_' + String(ids.length + 1).padStart(3, '0');
    try {
      const data = await request(
        tables,
        {
          table: {
            name,
            default_view_name: '表格视图',
            fields: family.fields.map(field_name => field_name===SUBJECT_FIELD
              ? subjectField : { field_name, type: field_name === '反馈附件' ? 17 : 1 }),
          },
        },
        'POST',
        deadline,
      );
      if (
        /^tbl[A-Za-z0-9]{6,50}$/.test(data.table_id) &&
        !ids.includes(data.table_id) &&
        data.table_id !== config.alumni &&
        data.table_id !== config.feedback
      )
        return data.table_id;
      fail('upstream', 502);
    } catch (error) {
      // Another instance may have won the same-name creation race.
      const fresh = await discover(kind, deadline);
      if (fresh[ids.length]) return fresh[ids.length];
      throw error;
    }
  }
  async function append(kind, ids, id, fields, deadline) {
    let table = ids.at(-1);
    let count = await size(table, kind, deadline);
    if (count >= ROTATE_AT) {
      // Recheck membership before allocating the next deterministic name.
      const current = await discover(kind, deadline);
      if (current.length > ids.length) return append(kind, current, id, fields, deadline);
      if (current.at(-1) !== table) fail('upstream', 502);
      table = await nextTable(kind, ids, deadline);
      ids = [...ids, table];
      count = await size(table, kind, deadline);
      if (count >= ROTATE_AT) fail('busy', 429);
    }
    await create(table, id, fields, deadline);
    if (count === ROTATE_AT - 1) {
      // The record is already committed. Do not report a false failure
      // if provisioning fails. The next append retries before writing.
      try {
        const fresh = await discover(kind, deadline);
        if (fresh.at(-1) === table) await nextTable(kind, fresh, deadline);
      } catch {
        console.warn('[homecoming] pending rollover', kind);
      }
    }
  }
  async function across(ids, fields, key, value, deadline) {
    const rows = [];
    for (let i = 0; i < ids.length; i += 3) {
      const batch = await Promise.all(ids.slice(i, i + 3).map((t) => search(t, fields, key, value, deadline)));
      for (const chunk of batch) for (const row of chunk) rows.push(row);
    }
    return rows;
  }
  async function store(event) {
    const { action, id, fields } = event;
    const deadline = Date.now() + 22400;
    const kind = action === 'feedback' ? 'feedback' : 'alumni';
    const ids = await partitions(kind, deadline);
    if (action === 'feedback') {
      const existing = await across(ids, ['反馈编号'], '反馈编号', id, deadline);
      if (existing.some((row) => fieldText(row.fields?.反馈编号) === id)) return;
      if (event.file) {
        const reply = await request(
          'drive/v1/medias/upload_all',
          mediaForm(event.file, config.base),
          'POST',
          deadline,
        );
        if (typeof reply.file_token !== 'string' || !reply.file_token || reply.file_token.length > 260)
          fail('upstream', 502);
        fields.反馈附件 = [{ file_token: reply.file_token }];
      }
      return append(kind, ids, id, fields, deadline);
    }
    const found = (await across(ids, ['登记编号'], '登记编号', id, deadline)).filter(
      (row) => fieldText(row.fields?.登记编号) === id,
    );
    if (found.length) {
      // Also clear any duplicate row left by a concurrent cold start on withdrawal.
      if (action === 'withdraw') {
        for (const row of found) await replace(row, fields, deadline);
        // Do not dispose of the browser's receipt until Feishu confirms that
        // the private fields have actually disappeared from the current rows.
        const verify = await across(ids, [...COLUMNS, '毕业班级'], '登记编号', id, deadline);
        const uncleared = verify.some((row) => {
          const f = row.fields;
          return (
            fieldText(f?.登记编号) === id &&
            (fieldText(f.登记状态) !== '已撤回' ||
              fieldText(f.毕业班级) !== '已撤回' ||
              [f.班号, f.毕业届别, f.袖标颜色, f.当年学号, f[SUBJECT_FIELD]].some((value) => fieldText(value) !== ''))
          );
        });
        if (uncleared) fail('upstream', 502);
      } else await replace(latest(found).get(id), fields, deadline);
    } else if (action !== 'withdraw') {
      if (!Object.hasOwn(fields, '当年学号')) fail('missing', 409);
      await append(kind, ids, id, fields, deadline);
    }
  }
  return {
    store,
    read: async () => {
      const deadline = Date.now() + 22400;
      const ids = await partitions('alumni', deadline);
      return summarize(await across(ids, COLUMNS, null, null, deadline));
    },
  };
}

async function readBody(request, max = 4608) {
  if (Number(request.headers.get('content-length')) > max) fail('too_large', 413);
  const reader = request.body?.getReader?.();
  if (!reader) {
    // Some managed Node adapters provide text() without a Web stream.
    if (typeof request.text !== 'function') fail('invalid');
    const body = await request.text();
    if (new TextEncoder().encode(body).length > max) fail('too_large', 413);
    try {
      return JSON.parse(body);
    } catch {
      fail('invalid');
    }
  }
  const decoder = new TextDecoder();
  let n = 0,
    body = '';
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    if ((n += chunk.value.byteLength) > max) {
      await reader.cancel();
      fail('too_large', 413);
    }
    body += decoder.decode(chunk.value, { stream: true });
  }
  try {
    return JSON.parse(body + decoder.decode());
  } catch {
    fail('invalid');
  }
}
// Per-worker load shedding. Addresses are used only for short-lived counters,
// never sent to Feishu. The site is an informal guestbook, not identity verification.
function throttle() {
  const counters = new Map();
  let minute = 0;
  return (request, clientIp, kind) => {
    const t = Math.floor(Date.now() / 60000);
    if (t !== minute) {
      counters.clear();
      minute = t;
    }
    const ip =
      clientIp ||
      request.headers.get('eo-connecting-ip') ||
      request.headers.get('x-real-ip') ||
      request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() ||
      '-';
    const key = kind + ':' + sha(String(ip).slice(0, 96)).slice(0, 32);
    if (counters.size > 6000 && !counters.has(key)) fail('busy', 429);
    const volume = (counters.get(kind) || 0) + 1,
      count = (counters.get(key) || 0) + 1;
    if (
      volume > (kind === 'read' ? 3600 : kind === 'media' ? 36 : 180) ||
      count > (kind === 'read' ? 100 : kind === 'feedback' ? 6 : kind === 'media' ? 3 : 14)
    )
      fail('busy', 429);
    counters.set(kind, volume);
    counters.set(key, count);
  };
}
export function createService({ send = fetch, origin, store = null, visitors = null, ttl = BOARD_MS } = {}) {
  const rate = throttle();
  let cached = null,
    query = null,
    revision = 0;
  let writers = Promise.resolve(),
    waiting = 0;
  async function write(event) {
    if (waiting >= 8) fail('busy', 429);
    waiting++;
    const operation = writers.then(async () => {
      await store.store(event);
      if (event.action !== 'feedback') {
        cached = null;
        query = null;
        revision++;
      }
    });
    writers = operation.catch(() => {}).finally(() => waiting--);
    return operation;
  }
  function read() {
    if (cached && cached.asOf + ttl > Date.now()) return cached;
    if (!query) {
      const rev = revision;
      query = store
        .read()
        .then((data) => {
          if (rev === revision) cached = data;
          return data;
        })
        .finally(() => {
          if (rev === revision) query = null;
        });
    }
    return query;
  }
  return async function homecoming({ request, env, clientIp }) {
    try {
      const url = new URL(request.url);
      if (url.search) fail('invalid');
      if (request.method !== 'GET' && request.method !== 'POST') fail('method', 405);
      const headers = request.headers;
      const from = headers.get('origin');
      const allowed = origin ? from === origin : publicOrigin(from);
      if ((from && !allowed) || headers.get('sec-fetch-site') === 'cross-site') fail('origin', 403);
      if (request.method === 'POST' && (!allowed || headers.get('x-yuss') !== 'return-1'))
        fail('origin', 403);
      if (request.method === 'POST' && headers.get('content-type')?.split(';')[0].trim() !== 'application/json')
        fail('format', 415);
      if (!store)
        store = feishu(
          credentials({
            YUSS_FEISHU: env?.YUSS_FEISHU || process.env.YUSS_FEISHU,
            YUSS_FEISHU_SECRET: env?.YUSS_FEISHU_SECRET || process.env.YUSS_FEISHU_SECRET,
          }),
          send,
        );
      if (request.method === 'GET') {
        rate(request, clientIp, 'read');
        const [stats, counter] = await Promise.all([read(), visitors?.(env)]);
        const visits = counter?.total ?? counter;
        const totals = {};
        if (Number.isSafeInteger(visits) && visits >= 0) {
          totals.visits = visits;
          if (Number.isSafeInteger(counter?.sessions) && counter.sessions >= visits)
            totals.sessions = counter.sessions;
        }
        // Never grant a second full TTL to an already cached snapshot.
        const age = Math.max(0, Date.now() - stats.asOf);
        const seconds = Math.max(0, Math.floor((Math.min(ttl, BOARD_MS) - age) / 1000));
        return respond({ ok: true, stats: { ...stats, ...totals } }, 200, seconds);
      }
      const media = headers.get('x-yuss-media') || '';
      if (media && media !== 'photo' && media !== 'video') fail('invalid');
      if (media) rate(request, clientIp, 'media');
      const bytes = media==='video' ? VIDEO_BYTES : media==='photo' ? PHOTO_BYTES : 0;
      const cap = Math.ceil(bytes / 3) * 4 + 4608;
      const event = normalize(await readBody(request, cap), media);
      rate(request, clientIp, event.action === 'feedback' ? 'feedback' : 'write');
      await write(event);
      return respond({ ok: true });
    } catch (e) {
      // Never reflect an upstream diagnostic or any submitted text.
      if (e?.publicCode) return respond({ ok: false, error: e.publicCode }, e.status);
      const timedOut = e?.name === 'TimeoutError' || e?.name === 'AbortError';
      return respond({ ok: false, error: timedOut ? 'timeout' : 'unavailable' }, timedOut ? 504 : 503);
    }
  };
}
// Makers reserves the local binding onRequest for its generated handler.
// Keep the interface stable but give the shared instance its own local name.
const homecomingEndpoint = createService({ visitors: env => (env?.WECHAT_APP_SECRET || process.env.WECHAT_APP_SECRET) ? arrivals.counts(env) : undefined });
export { homecomingEndpoint as onRequest };
