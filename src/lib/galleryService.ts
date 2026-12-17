import { getSupabaseClient } from './supabaseClient';
import { compressImageUnder200Kb } from './imageCompression';

export interface GalleryRecord {
  id: string;
  title: string;
  kicker: string;
  category: 'bridal' | 'hair' | 'skincare' | 'transformations' | 'salon';
  categoryLabel: string;
  description: string;
  priceLabel: string;
  imageUrl: string;
  imageAlt: string;
  published: boolean;
  sortOrder: number;
}

function mapGalleryRow(r: Record<string, unknown>): GalleryRecord {
  const cat = String(r.category || 'bridal');
  const validCat =
    cat === 'hair' || cat === 'skincare' || cat === 'transformations' || cat === 'salon'
      ? cat
      : 'bridal';
  return {
    id: String(r.id || ''),
    title: String(r.title || ''),
    kicker: String(r.kicker || ''),
    category: validCat,
    categoryLabel: String(r.category_label || ''),
    description: String(r.description || ''),
    priceLabel: String(r.price_label || ''),
    imageUrl: String(r.image_url || ''),
    imageAlt: String(r.image_alt || ''),
    published: r.published !== false,
    sortOrder: Number(r.sort_order ?? 100),
  };
}

export async function fetchAdminGalleryItems(): Promise<GalleryRecord[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('gallery')
    .select('*')
    .order('sort_order', { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => mapGalleryRow(r as Record<string, unknown>));
}

export async function uploadAndCreateGalleryItem(input: {
  file: File;
  title: string;
  category: GalleryRecord['category'];
  categoryLabel: string;
  description?: string;
  priceLabel?: string;
}): Promise<GalleryRecord> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  const { blob, contentType, ext } = await compressImageUnder200Kb(input.file);
  const id = `gal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const storagePath = `looks/${id}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from('gallery')
    .upload(storagePath, blob, { contentType, upsert: true });
  if (uploadErr) throw new Error(uploadErr.message);

  const { data: pubData } = supabase.storage.from('gallery').getPublicUrl(storagePath);
  const imageUrl = pubData.publicUrl;

  const { data, error } = await supabase
    .from('gallery')
    .insert({
      id,
      title: input.title.trim().slice(0, 80),
      kicker: input.categoryLabel.trim().slice(0, 40),
      category: input.category,
      category_label: input.categoryLabel.trim().slice(0, 40),
      description: (input.description || '').trim().slice(0, 240),
      price_label: (input.priceLabel || '').trim().slice(0, 40),
      image_url: imageUrl,
      image_alt: input.title.trim().slice(0, 120),
      published: true,
      sort_order: 10,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return mapGalleryRow(data as Record<string, unknown>);
}

export async function toggleGalleryItemPublished(
  id: string,
  published: boolean
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('gallery').update({ published }).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteGalleryItem(id: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('gallery').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

import { useEffect, useState } from 'react';

let memoryPublishedGallery: GalleryRecord[] = [];
let galleryUnsubscribe: (() => void) | null = null;
const galleryListeners = new Set<(items: GalleryRecord[]) => void>();

export function ensurePublicGalleryListener(): void {
  if (galleryUnsubscribe || typeof window === 'undefined') return;
  const supabase = getSupabaseClient();
  if (!supabase) return;

  let active = true;
  const load = async () => {
    try {
      const { data, error } = await supabase
        .from('gallery')
        .select('*')
        .eq('published', true)
        .order('sort_order', { ascending: true });
      if (!active || error) return;
      memoryPublishedGallery = (data ?? []).map((r) =>
        mapGalleryRow(r as Record<string, unknown>)
      );
      galleryListeners.forEach((cb) => cb(memoryPublishedGallery));
    } catch {
      // Fallback silently to local gallery items
    }
  };

  void load();

  const channel = supabase
    .channel('public-gallery-realtime')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'gallery' },
      () => {
        void load();
      }
    )
    .subscribe();

  galleryUnsubscribe = () => {
    active = false;
    void supabase.removeChannel(channel);
  };
}

export function usePublishedGallery(): GalleryRecord[] {
  const [items, setItems] = useState<GalleryRecord[]>(() => memoryPublishedGallery);
  useEffect(() => {
    const listener = (next: GalleryRecord[]) => setItems(next);
    galleryListeners.add(listener);
    ensurePublicGalleryListener();
    return () => {
      galleryListeners.delete(listener);
    };
  }, []);
  return items;
}
