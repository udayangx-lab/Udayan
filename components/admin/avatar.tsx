const initials = (name: string) => name.split(/\s+/).filter(word => /^\p{L}/u.test(word)).slice(0, 2).map(word => word[0].toUpperCase()).join('') || 'U';
export default function Avatar({name, photo, large}: {name: string; photo: string; large?: boolean}) {
  return <span className={large ? 'admin-avatar large' : 'admin-avatar'} aria-hidden="true">{photo ? <img src={photo} alt=""/> : initials(name)}</span>;
}
