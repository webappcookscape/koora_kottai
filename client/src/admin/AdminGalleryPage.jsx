import { useEffect, useState } from 'react';
import { Trash2, Upload, Star } from 'lucide-react';
import { adminApi, getErrorMessage } from '../services/api';

export default function AdminGalleryPage() {
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState('Resort');
  const [file, setFile] = useState(null);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = async () => {
    const { data } = await adminApi.get('/gallery');
    setItems(data.data || []);
  };

  useEffect(() => { load().catch((e) => setErr(getErrorMessage(e))); }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setErr('Please choose an image file.');
      return;
    }
    setMsg(''); setErr('');
    const fd = new FormData();
    fd.append('title', title);
    fd.append('caption', caption);
    fd.append('category', category);
    fd.append('image', file);

    try {
      await adminApi.post('/gallery', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setMsg('Photo uploaded to gallery.');
      setTitle(''); setCaption(''); setFile(null);
      await load();
    } catch (e2) { setErr(getErrorMessage(e2)); }
  };

  const setHero = async (item) => {
    await adminApi.put(`/gallery/${item.id}`, { isHero: !item.isHero });
    await load();
  };

  const removeItem = async (id) => {
    if (!window.confirm('Remove this photograph?')) return;
    await adminApi.delete(`/gallery/${id}`);
    await load();
  };

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-forest">Gallery Management</h1>
      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs">{msg}</div>}
      {err && <div className="p-3 rounded-xl bg-rose-50 text-rose-800 text-xs">{err}</div>}

      <form onSubmit={handleUpload} className="bg-white rounded-2xl border border-beige p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
        <input required placeholder="Photo Title" value={title} onChange={(e) => setTitle(e.target.value)} className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
        <input placeholder="Category (Pool, Cottage...)" value={category} onChange={(e) => setCategory(e.target.value)} className="h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-xs" />
        <button type="submit" className="h-10 px-4 rounded-xl bg-forest text-cream text-xs font-semibold flex items-center justify-center gap-1.5">
          <Upload className="w-4 h-4" /> Upload Photo
        </button>
        <input placeholder="Caption (optional)" value={caption} onChange={(e) => setCaption(e.target.value)} className="sm:col-span-2 lg:col-span-4 h-10 px-3 rounded-xl bg-cream border border-beige-dark text-xs" />
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((item) => (
          <div key={item.id} className="bg-white rounded-2xl border border-beige overflow-hidden shadow-sm">
            <img src={item.imageUrl} alt={item.title} className="w-full h-48 object-cover" />
            <div className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-gold-dark">{item.category}</span>
                {item.isHero && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold/25 text-earth-dark">Hero</span>}
              </div>
              <h3 className="font-serif text-xl font-semibold text-forest">{item.title}</h3>
              <div className="flex gap-2 pt-1">
                <button onClick={() => setHero(item)} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cream text-[11px] font-semibold">
                  <Star className="w-3.5 h-3.5" /> {item.isHero ? 'Unset Hero' : 'Set Hero'}
                </button>
                <button onClick={() => removeItem(item.id)} className="ml-auto p-1.5 rounded-lg text-rose-600 hover:bg-rose-50">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
