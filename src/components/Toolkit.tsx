import { SKILLS } from '../data/content';
import { SKILL_GROUP_ICONS, Tag } from './icons';

export function Toolkit() {
  return (
    <section id="toolkit" className="section" aria-labelledby="toolkit-title">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">04 / Toolkit</span>
          <h2 id="toolkit-title" className="h2">What I build with</h2>
        </div>
        <div className="toolkit">
          <div className="skills">
            {SKILLS.map((s) => {
              const GroupIcon = SKILL_GROUP_ICONS[s.group];
              return (
                <div className="skills__group" key={s.group}>
                  <h3 className="skills__title">
                    {GroupIcon && <GroupIcon className="ic skills__icon" aria-hidden="true" focusable="false" />}
                    {s.group}
                  </h3>
                  <ul className="tags" style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                    {s.items.map((item) => (
                      <Tag key={item} name={item} as="li" />
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
