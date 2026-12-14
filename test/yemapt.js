const assert = require('assert').strict;
const { parseFeed, rss } = require('../app/libs/yemapt');
const Site = require('../app/libs/site/YemaPT');

async function main () {
  const xml = `<rss xmlns:torznab="http://torznab.com/schemas/2015/feed"><channel><item>
    <title>Example</title><guid isPermaLink="false">opaque</guid>
    <link>https://www.yemapt.org/api/torrent/download1?token=sample</link>
    <size>123</size><pubDate>Tue, 15 Dec 2026 00:00:00 +0800</pubDate>
    <torznab:attr name="infohash" value="${'a'.repeat(40)}"/>
    <torznab:attr name="torrentid" value="42"/>
    <torznab:attr name="downloadvolumefactor" value="0.0"/>
    </item></channel></rss>`;
  const [item] = await parseFeed(xml);
  assert.equal(item.hash, 'a'.repeat(40));
  assert.equal(item.link, 'https://www.yemapt.org/#/torrent/detail/42');
  assert.equal(item.yemaFree, true);
  assert.deepEqual(await parseFeed(xml.replace('www.yemapt.org', 'example.org')), []);
  await assert.rejects(rss('https://example.org/'));
  await assert.rejects(new Site().getDownloadLink('https://example.org/42'));
}

main().catch(err => { console.error(err); process.exitCode = 1; });
