import { createService } from '../../src/server/return-service.mjs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
export const secret = 'sample-not-a-live-secret';
export const env = {
  YUSS_FEISHU_SECRET: secret,
  YUSS_FEISHU: JSON.stringify({
    appId: 'cli_example',
    base: 'ExampleOnly000000',
    feedback: 'tblFeedback',
    alumni: 'tblAlumni',
  }),
};
export function simulatedBase(origin, { legacyColumns = false, legacySubjects = false } = {}) {
  let subjectColumn = !legacySubjects;
  let modified = 1700000000000;
  const mediaUploads = [],
    log = [],
    tokens = new Map(),
    partitions = new Map(),
    feedback = [],
    alumni = [];
  const send = async (addr, init) => {
    const url = new URL(addr),
      body = init.body instanceof FormData ? init.body : init.body ? JSON.parse(init.body) : {};
    assert.equal(url.origin, 'https://open.feishu.cn');
    assert.equal(init.redirect, 'error');
    assert(!addr.includes(secret));
    if (addr.endsWith('tenant_access_token/internal')) {
      assert.equal(body.app_secret, secret);
      return Response.json({ code: 0, tenant_access_token: 'server-only', expire: 7200 });
    }
    assert.equal(init.headers.Authorization, 'Bearer server-only');
    if (url.pathname.endsWith('/drive/v1/medias/upload_all')) {
      assert(body instanceof FormData);
      assert.equal(body.get('parent_node'), 'ExampleOnly000000');
      assert.equal(+body.get('size'), body.get('file').size);
      assert.equal(body.get('parent_type'), body.get('file').type.startsWith('video/') ? 'bitable_file' : 'bitable_image');
      assert(!init.headers['Content-Type']);
      mediaUploads.push(body);
      return Response.json({ code: 0, data: { file_token: 'testMedia' + mediaUploads.length } });
    }
    if (url.pathname.endsWith('/tables')) {
      if (init.method === 'GET')
        return Response.json({
          code: 0,
          data: {
            items: [...partitions].map(([table_id, row]) => ({ table_id, name: row.name })),
            has_more: false,
          },
        });
      assert.equal(init.method, 'POST');
      const { name, fields } = body.table;
      if ([...partitions.values()].some((t) => t.name === name)) return Response.json({ code: 1254013 });
      assert(fields.every((f) => f.type === (f.field_name === '反馈附件' ? 17 : f.field_name==='最喜欢的课' ? 4 : 1)));
      const table_id = 'tblSplit' + (partitions.size + 1);
      partitions.set(table_id, { name, fields, rows: [] });
      return Response.json({ code: 0, data: { table_id } });
    }
    const tableId = url.pathname.split('/tables/')[1].split('/')[0];
    const table =
      tableId === 'tblFeedback' ? feedback : tableId === 'tblAlumni' ? alumni : partitions.get(tableId).rows;
    const fields = body.fields;
    log.push({ url, body });
    if (url.pathname.endsWith('/fields')) {
      assert.equal(init.method,'POST');
      assert.equal(tableId,'tblAlumni');
      assert.equal(body.field_name,'最喜欢的课');
      assert.equal(body.type,4);
      if (subjectColumn) return Response.json({code:1254014});
      subjectColumn=true;
      return Response.json({code:0,data:{field:body}});
    }
    if (!subjectColumn && tableId==='tblAlumni' &&
        [...(body.field_names || []),...Object.keys(fields || {})].includes('最喜欢的课'))
      return Response.json({code:1254045,msg:'FieldNameNotFound'});
    if (!legacyColumns && [...(body.field_names || []), ...Object.keys(fields || {})]
      .some((key) => key === '提交时间' || key === '更新时间')) {
      return Response.json({ code: 1254045, msg: 'FieldNameNotFound' });
    }
    if (url.pathname.endsWith('/search')) {
      const match = body.filter?.conditions[0];
      let all = match ? table.filter((t) => t.fields[match.field_name] === match.value[0]) : table;
      const offset = Number(url.searchParams.get('page_token') || 0);
      const size = Math.min(Number(url.searchParams.get('page_size')), table.length > 100 ? 500 : 2);
      const items = all.slice(offset, offset + size).map((r) => ({
        record_id: r.record_id,
        ...(body.automatic_fields ? {
          created_time: r.created_time,
          last_modified_time: r.last_modified_time,
          last_modified_by: { name: 'private-editor-fixture' },
        } : {}),
        fields: Object.fromEntries(
          Object.entries(r.fields)
            .filter(([k, v]) => v && body.field_names.includes(k))
            .map(([k, v]) => [k, k==='最喜欢的课' ? v : [{ type: 'text', text: v }]]),
        ),
      }));
      return Response.json({
        code: 0,
        data: {
          items,
          total: all.length,
          page_token: String(offset + size),
          has_more: offset + size < all.length,
        },
      });
    }
    let record;
    if (init.method === 'POST') {
      const token = url.searchParams.get('client_token');
      assert.match(token, /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
      record = tokens.get(token);
      if (!record) {
        record = { record_id: 'rec' + randomUUID().replaceAll('-', ''), fields };
        record.created_time = record.last_modified_time = ++modified;
        tokens.set(token, record);
        table.push(record);
      }
    } else {
      assert.equal(init.method, 'PUT');
      record = table.find((r) => r.record_id === url.pathname.split('/').at(-1));
      assert(record);
      Object.assign(record.fields, fields);
      record.last_modified_time = ++modified;
    }
    return Response.json({ code: 0, data: { record } });
  };
  return {
    service: createService({ send, origin }),
    mediaUploads,
    alumni,
    feedback,
    log,
    send,
    partitions,
  };
}
