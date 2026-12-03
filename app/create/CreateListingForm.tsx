"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIES } from "@/lib/categories";
import { getSupabase, LISTING_IMAGES_BUCKET } from "@/lib/supabase";
import { formatPrice } from "@/lib/format";
import { SetupNotice } from "@/components/SetupNotice";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";

export function CreateListingForm() {
  const router = useRouter();
  const supabase = getSupabase();

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");
  const [email, setEmail] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Next.js keeps visited pages mounted (hidden) with Cache Components, so the
  // form would still hold the last listing when the user comes back. Clear it.
  function resetForm() {
    formRef.current?.reset(); // clears the uncontrolled file input
    setFile(null);
    setPreview(null);
    setTitle("");
    setCategory("");
    setPrice("");
    setLocation("");
    setEmail("");
    setDescription("");
    setError(null);
    setSubmitting(false);
  }

  // Free the blob URL when it is replaced or the form unmounts.
  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setError(null);
    if (f && !ALLOWED_TYPES.includes(f.type)) {
      setError("Photo must be a JPEG, PNG, WebP or GIF image.");
      e.target.value = "";
      return;
    }
    if (f && f.size > MAX_BYTES) {
      setError("Photo must be 5 MB or smaller.");
      e.target.value = "";
      return;
    }
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) return;
    setError(null);

    const priceNum = Number(price);
    if (!file) return setError("Please add a photo.");
    if (!title.trim()) return setError("Please enter a title.");
    if (!category) return setError("Please choose a category.");
    if (price === "" || !Number.isFinite(priceNum) || priceNum < 0)
      return setError("Please enter a valid price (0 or more).");
    if (!EMAIL_RE.test(email.trim())) return setError("Please enter a valid email address.");

    setSubmitting(true);
    try {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${crypto.randomUUID()}.${ext || "jpg"}`;
      const { error: uploadError } = await supabase.storage
        .from(LISTING_IMAGES_BUCKET)
        .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
      if (uploadError) throw new Error(`Photo upload failed: ${uploadError.message}`);

      const {
        data: { publicUrl },
      } = supabase.storage.from(LISTING_IMAGES_BUCKET).getPublicUrl(path);

      const { data, error: insertError } = await supabase
        .from("listings")
        .insert({
          title: title.trim(),
          category,
          price: Math.round(priceNum * 100) / 100,
          location: location.trim() || null,
          email: email.trim(),
          description: description.trim(),
          image_url: publicUrl,
        })
        .select("id")
        .single();
      if (insertError) throw new Error(`Saving listing failed: ${insertError.message}`);

      resetForm();
      router.push(`/listings/${data.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSubmitting(false);
    }
  }

  if (!supabase) return <SetupNotice />;

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-4 rounded-lg bg-white p-5 shadow-sm" noValidate>
        <div>
          <span className="mb-1 block text-sm font-medium">Photo *</span>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-600 hover:bg-zinc-50">
            <span className="font-semibold text-blue-600">{file ? "Change photo" : "Add photo"}</span>
            <span className="mt-1 text-xs">{file ? file.name : "JPEG, PNG, WebP or GIF (max 5 MB)"}</span>
            <input
              type="file"
              accept={ALLOWED_TYPES.join(",")}
              onChange={onFileChange}
              className="sr-only"
              required
            />
          </label>
        </div>

        <Field label="Title *">
          <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required />
        </Field>

        <Field label="Category *">
          <select className={inputClass} value={category} onChange={(e) => setCategory(e.target.value)} required>
            <option value="">Select a category</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Price (USD) *">
          <input
            className={inputClass}
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
        </Field>

        <Field label="Location">
          <input className={inputClass} value={location} onChange={(e) => setLocation(e.target.value)} maxLength={120} placeholder="e.g. Palo Alto, CA" />
        </Field>

        <Field label="Contact email *">
          <input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>

        <Field label="Description">
          <textarea className={`${inputClass} min-h-28`} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={5000} />
        </Field>

        {error && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700" role="alert">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {submitting ? "Publishing…" : "Create listing"}
        </button>
      </form>

      {/* Live preview */}
      <section className="hidden rounded-lg bg-white p-5 shadow-sm md:block" aria-label="Preview">
        <h2 className="mb-3 text-sm font-semibold text-zinc-500">Preview</h2>
        <div className="aspect-[4/3] overflow-hidden rounded-md bg-zinc-100">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview
            <img src={preview} alt="" className="h-full w-full object-contain" />
          ) : (
            <div className="grid h-full place-items-center text-sm text-zinc-400">Your listing preview</div>
          )}
        </div>
        <p className="mt-4 text-xl font-bold">{title || "Title"}</p>
        <p className="text-lg">{price !== "" && Number(price) >= 0 ? formatPrice(Number(price)) : "Price"}</p>
        <p className="text-sm text-zinc-500">
          Listed just now{location ? ` in ${location}` : ""}
          {category ? ` · ${category}` : ""}
        </p>
        <h3 className="mt-4 font-semibold">Details</h3>
        <p className="whitespace-pre-wrap text-sm text-zinc-700">{description || "Description will appear here."}</p>
        <h3 className="mt-4 font-semibold">Seller information</h3>
        <p className="text-sm text-zinc-700">{email || "seller@email.com"}</p>
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}
