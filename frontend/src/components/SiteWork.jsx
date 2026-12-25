// Photos and short clips from PestKill's own anti-termite jobs, for both methods.
// Clips have no sound and load only when the visitor presses play.
import { soilWork, pipeWork } from '../data/media';
import './SiteWork.css';

const Item = ({ item }) => (
  <figure className="work-item">
    {item.video ? (
      <video controls playsInline muted preload="none" poster={item.src} width={item.width} height={item.height} aria-label={item.alt}>
        <source src={item.video} type="video/mp4" />
      </video>
    ) : (
      <img src={item.src} width={item.width} height={item.height} alt={item.alt} loading="lazy" />
    )}
    <figcaption>{item.caption}</figcaption>
  </figure>
);

// Home page: one row with both soil clips and two pipe photos.
export const HomeWork = () => <div className="work-grid work-grid-4">{[...soilWork.slice(0, 2), ...pipeWork.slice(0, 2)].map((m) => <Item key={m.src} item={m} />)}</div>;

export const SoilWork = () => <div className="work-grid work-grid-3 work-soil">{soilWork.map((m) => <Item key={m.src} item={m} />)}</div>;
export const PipeWork = ({ limit }) => <div className="work-grid work-grid-3">{pipeWork.slice(0, limit).map((m) => <Item key={m.src} item={m} />)}</div>;
