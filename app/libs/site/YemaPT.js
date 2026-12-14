const api = require('../yemapt');

class Site {
  constructor () {
    this.name = 'YemaPT';
    this.url = api.base + '/';
    this.id = 102;
  }

  async getInfo () {
    const data = await api.post('user/fetchBasicInfo.json', this.cookie);
    return {
      username: data.name,
      uid: data.id,
      bonus: data.bonus,
      level: String(data.level),
      upload: data.promotionUploadSize,
      download: data.promotionDownloadSize,
      seeding: null,
      seedingSize: null,
      leeching: null
    };
  }

  async searchTorrent (keyword) {
    const params = new URLSearchParams({ t: 'search', q: keyword, limit: '100', apikey: this.cookie.trim() });
    const rows = await api.rss(api.endpoint + '?' + params);
    const torrentList = rows.map(row => ({
      site: this.site,
      title: row.name,
      subtitle: row.description,
      category: row.category,
      id: row.id,
      link: row.link,
      seeders: row.seeders,
      leechers: row.leechers,
      snatches: row.snatches,
      size: row.size,
      time: row.pubTime,
      tags: row.yemaFree ? ['免费'] : []
    }));
    return { site: this.site, torrentList };
  }

  async getDownloadLink (link) {
    const id = String(link).slice(api.detail.length);
    if (link !== api.detail + id || !/^\d+$/.test(id)) throw new Error('无效的 YemaPT 详情链接');
    const token = await api.post('torrent/generateDownloadKey.json?id=' + id, this.cookie);
    return api.base + '/api/torrent/download1?token=' + encodeURIComponent(token);
  }
}

module.exports = Site;
