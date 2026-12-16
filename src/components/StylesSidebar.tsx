import React, { useMemo, useState } from 'react';
import { PanelLeftClose, PanelLeftOpen, Search, Star } from 'lucide-react';
import { STYLE_CATEGORIES, STYLES } from '../engine/charsets';
import { StyleCategory, StyleId } from '../types/editor';
import { Translations } from '../i18n/translations';

interface StylesSidebarProps {
  activeStyle: StyleId;
  onSelectStyle: (id: StyleId) => void;
  favorites: StyleId[];
  onToggleFavorite: (id: StyleId) => void;
  t: Translations;
}

export const StylesSidebar: React.FC<StylesSidebarProps> = ({
  activeStyle,
  onSelectStyle,
  favorites,
  onToggleFavorite,
  t,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<StyleCategory | 'Favorites'>('All');

  const categoryLabel = (cat: StyleCategory) => {
    switch (cat) {
      case 'All': return t.catAll;
      case 'ASCII & Text': return t.catAscii;
      case 'Pixel & Blocks': return t.catPixel;
      case 'Print & Paper': return t.catPrint;
      case 'Geometric & Signal': return t.catGeo;
    }
  };

  const filtered = useMemo(() => {
    return STYLES.filter((s) => {
      if (category === 'Favorites' && !favorites.includes(s.id)) return false;
      if (category !== 'All' && category !== 'Favorites' && s.category !== category) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q) || s.category.toLowerCase().includes(q);
      }
      return true;
    });
  }, [category, favorites, query]);

  if (collapsed) {
    return (
      <aside className="styles-sidebar collapsed">
        <div className="panel-header" style={{ justifyContent: 'center', padding: '10px 0' }}>
          <button className="icon-btn" onClick={() => setCollapsed(false)} title={t.expandStyles}>
            <PanelLeftOpen size={16} />
          </button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '8px 0', overflowY: 'auto' }}>
          {STYLES.map((s) => (
            <button
              key={s.id}
              title={s.name}
              onClick={() => onSelectStyle(s.id)}
              className={`rail-btn ${activeStyle === s.id ? 'active' : ''}`}
              style={{ fontFamily: 'var(--font-mono)', fontSize: 10 }}
            >
              {s.glyph.slice(0, 2)}
            </button>
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside className="styles-sidebar">
      <div className="panel-header">
        <span className="panel-title">{t.stylesTitle} ({STYLES.length})</span>
        <button className="icon-btn" onClick={() => setCollapsed(true)} title={t.collapseStyles} style={{ height: 24, padding: '0 4px' }}>
          <PanelLeftClose size={15} />
        </button>
      </div>

      <div className="search-box">
        <Search size={13} color="#71717a" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchStyles}
        />
      </div>

      <div className="category-pills">
        {STYLE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            className={`pill ${category === cat ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {categoryLabel(cat)}
          </button>
        ))}
        <button
          className={`pill ${category === 'Favorites' ? 'active' : ''}`}
          onClick={() => setCategory('Favorites')}
        >
          ★ {favorites.length}
        </button>
      </div>

      <div className="styles-grid">
        {filtered.map((s) => {
          const isFav = favorites.includes(s.id);
          return (
            <div
              key={s.id}
              className={`style-card ${activeStyle === s.id ? 'active' : ''}`}
              onClick={() => onSelectStyle(s.id)}
              title={s.description}
            >
              <button
                type="button"
                className={`fav-star ${isFav ? 'starred' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite(s.id);
                }}
              >
                <Star size={12} fill={isFav ? '#facc15' : 'none'} />
              </button>
              <div className="style-glyph-preview" style={{ color: s.accent }}>
                {s.glyph}
              </div>
              <div>
                <div className="style-card-name">{s.name}</div>
                <div className="style-card-cat">{categoryLabel(s.category)}</div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div style={{ gridColumn: '1 / -1', color: 'var(--text-muted)', textAlign: 'center', padding: 24, fontSize: 12 }}>
            {t.noStylesFound}
          </div>
        )}
      </div>
    </aside>
  );
};
