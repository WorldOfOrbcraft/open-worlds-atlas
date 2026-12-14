// Licences and attribution of each world, what the site adds, and where the data and the code are.
import type { SiteIndex } from '../../data/types'
import { localized } from '@dajiaohuang/orbcraft/content'
import { T, useLang } from '../ui'

export function AboutPage({ index }: { index: SiteIndex }) {
  const lang = useLang()
  return (
    <article className="entry">
      <h1><T en="Licences and sources" zh="许可与来源" /></h1>
      <p><T en="This atlas is unofficial and non-commercial. Each world below is used under the licence its creators chose; the text here is written for this site in its own words, and the site's own versions are shared under the same terms as each world (CC0 for Grayshore, CC BY-SA 4.0 for Valdris). No images, logos or fonts of the projects are used."
        zh="本图集为非官方、非商业作品。以下各世界均按其创作者选择的许可使用；本站文字以自己的话写成，并按各世界相同的条款共享（灰岸 CC0、瓦尔德里斯 CC BY-SA 4.0）。本站不使用各项目的图片、标志或字体。" /></p>
      {index.worlds.map(w => (
        <section key={w.id}>
          <h2>{localized(w.title, lang)}</h2>
          <p><a href={w.license.url} rel="license">{w.license.content}</a></p>
          <p>{localized(w.attribution, lang)}</p>
          <p className="note">{localized(w.map.note, lang)}</p>
          <p><a href={`/data/${w.id}/pack.json`} download><T en="Download this world's content pack (JSON)" zh="下载此世界的内容包（JSON）" /></a></p>
        </section>
      ))}
      <section>
        <h2><T en="Data kinds" zh="数据类别" /></h2>
        <ul>
          <li><T en="Real-world data: the coastline of San Francisco Bay (Natural Earth, public domain) and the positions of present-day landmarks." zh="现实数据：旧金山湾海岸线（Natural Earth，公有领域）与现今地标的位置。" /></li>
          <li><T en="From the setting: what the creators wrote, retold here." zh="出自原作：创作者所写的内容，在此转述。" /></li>
          <li><T en="Illustrative: everything this site drew or placed where the sources give only directions, such as the whole map of Valdris and the fine detail of its coasts." zh="示意：原作只给方位时由本站绘制或摆放的一切，例如瓦尔德里斯的整张地图及其海岸细节。" /></li>
        </ul>
      </section>
      <section>
        <h2><T en="Code" zh="代码" /></h2>
        <p><T en="The site's code is MIT-licensed and built on Orbcraft. The repository explains how to start a new world atlas from it:" zh="站点代码采用 MIT 许可，基于 Orbcraft 构建。仓库说明了如何以它为起点新建一个世设图集：" /> <a href="https://github.com/WorldOfOrbcraft/open-worlds-atlas">github.com/WorldOfOrbcraft/open-worlds-atlas</a></p>
      </section>
    </article>
  )
}
