const { promisify } = require('util');
const request = promisify(require('request'));
const parse = promisify(require('xml2js').parseString);

const base = 'https://www.yemapt.org';
const endpoint = base + '/openApi/torznab/api';
const detail = base + '/#/torrent/detail/';

async function fetchBody (url, key) {
  let response;
  try {
    response = await request({
      url,
      method: key ? 'POST' : 'GET',
      headers: { 'User-Agent': 'Vertex-YemaPT/1.0', ...(key && { Authorization: key }) },
      followRedirect: false,
      gzip: true,
      timeout: 20000
    });
  } catch (_) {
    throw new Error('YemaPT 请求失败');
  }
  if (response.statusCode !== 200) throw new Error('YemaPT HTTP ' + response.statusCode);
  return response.body;
}

async function post (path, key) {
  if (!key || !key.trim()) throw new Error('请填写 API Auth Key');
  const body = await fetchBody(base + '/openApi/' + path, key.trim());
  let result;
  try {
    result = JSON.parse(body);
  } catch (_) {
    throw new Error('YemaPT 返回格式错误');
  }
  if (result.success !== true || !result.data) throw new Error('YemaPT API 请求被拒绝，请检查 Auth Key 和权限');
  return result.data;
}

async function parseFeed (body) {
  let feed;
  try {
    feed = await parse(body);
  } catch (_) {
    throw new Error('YemaPT RSS 解析失败');
  }
  if (!feed.rss || !feed.rss.channel) throw new Error('YemaPT RSS 格式错误');
  const torrents = [];
  for (const item of feed.rss.channel[0].item || []) {
    const attrs = Object.fromEntries((item['torznab:attr'] || []).map(a => [a.$.name, a.$.value]));
    const id = attrs.torrentid;
    const url = item.enclosure?.[0].$.url || item.link?.[0];
    if (!/^\d+$/.test(id) || !/^[a-f0-9]{40}$/i.test(attrs.infohash) ||
      !url?.startsWith(base + '/api/torrent/download1?token=')) continue;
    torrents.push({
      id,
      url,
      link: detail + id,
      hash: attrs.infohash.toLowerCase(),
      name: item.title[0],
      description: item.description?.[0] || '',
      size: Number(attrs.size || item.size[0]),
      pubTime: Math.floor(Date.parse(item.pubDate[0]) / 1000),
      seeders: +attrs.seeders,
      leechers: +attrs.leechers,
      snatches: +attrs.grabs,
      category: attrs.category || '',
      yemaFree: /^0(?:\.0+)?$/.test(attrs.downloadvolumefactor)
    });
  }
  return torrents;
}

async function rss (url) {
  const parsed = new URL(url);
  if (parsed.origin + parsed.pathname !== endpoint) throw new Error('YemaPT Torznab 地址错误');
  return parseFeed(await fetchBody(url));
}

module.exports = { base, endpoint, detail, post, parseFeed, rss };
