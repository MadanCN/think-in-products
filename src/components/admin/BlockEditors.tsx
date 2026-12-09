"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { columnCount, newColumn, uid } from "@/lib/blocks";
import type { Annotation, Block, CheckYourselfBlock, Column, ColumnImage, ColumnsBlock, ColumnsLayout, ImagePlacement, ImageShape, GalleryBlock, GalleryImage, MakeTheCallBlock, Option, Pen } from "@/lib/types";
import { uploadImage } from "./store";

type Change<B> = (patch: Partial<B>) => void;

/* Small building blocks ---------------------------------------------------- */

export function AutoText({
  value,
  onChange,
  className = "field",
  placeholder,
  minRows = 1,
  inputRef,
  onKeyDown,
  ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
  placeholder?: string;
  minRows?: number;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
  onKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  ariaLabel?: string;
}) {
  const local = useRef<HTMLTextAreaElement>(null);
  const ref = inputRef ?? local;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value, ref]);
  return (
    <textarea
      ref={ref}
      className={className}
      value={value}
      rows={minRows}
      placeholder={placeholder}
      aria-label={ariaLabel ?? placeholder}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
    />
  );
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label style={{ display: "block" }}>
      <span className="label">{label}</span>
      {children}
      {hint ? <span className="small" style={{ display: "block", marginTop: 4 }}>{hint}</span> : null}
    </label>
  );
}

function PenToggle({ value, onChange }: { value: Pen; onChange: (p: Pen) => void }) {
  return (
    <span className="toggle" role="group" aria-label="Pen colour">
      <button type="button" aria-pressed={value === "red"} onClick={() => onChange("red")} style={{ color: value === "red" ? undefined : "var(--red)" }}>Red pen</button>
      <button type="button" aria-pressed={value === "blue"} onClick={() => onChange("blue")} style={{ color: value === "blue" ? undefined : "var(--blue)" }}>Blue pen</button>
    </span>
  );
}

function ListEditor({ items, onChange, placeholder, min = 1, max = 8, addLabel }: { items: string[]; onChange: (v: string[]) => void; placeholder: string; min?: number; max?: number; addLabel: string }) {
  return (
    <div className="stack" style={{ gap: 6 }}>
      {items.map((it, i) => (
        <div className="row" key={i}>
          <span className="small" style={{ width: 18, textAlign: "right" }}>{i + 1}</span>
          <input className="field" value={it} placeholder={placeholder} aria-label={`${placeholder} ${i + 1}`} onChange={(e) => onChange(items.map((x, j) => (j === i ? e.target.value : x)))} />
          <button type="button" className="icon-btn" aria-label="Remove" disabled={items.length <= min} onClick={() => onChange(items.filter((_, j) => j !== i))}>×</button>
        </div>
      ))}
      {items.length < max ? (
        <button type="button" className="linkbtn" style={{ alignSelf: "flex-start" }} onClick={() => onChange([...items, ""])}>+ {addLabel}</button>
      ) : null}
    </div>
  );
}

export function ImagePicker({ src, onChange }: { src: string; local?: boolean; onChange: (src: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function pick(file?: File | null) {
    if (!file) return;
    setBusy(true);
    setErr("");
    try {
      onChange(await uploadImage(file));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    }
    setBusy(false);
  }
  return (
    <div
      className="stack"
      style={{ gap: 6 }}
      onPaste={(e) => {
        const f = Array.from(e.clipboardData.files)[0];
        if (f) {
          e.preventDefault();
          void pick(f);
        }
      }}
    >
      <div className="row" style={{ flexWrap: "wrap" }}>
        <label className="btn btn-sm" style={{ minHeight: 36 }}>
          {busy ? "Uploading..." : src ? "Replace image" : "Upload image"}
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
        <span className="small">or paste a screenshot here, or a link:</span>
      </div>
      <input className="field" placeholder="https://..." value={src} onChange={(e) => onChange(e.target.value)} aria-label="Image link" />
      {err ? <span style={{ color: "var(--red)", fontSize: 14 }}>{err}</span> : null}
    </div>
  );
}

/* Picture size: starts full width; presets or a slider make it smaller. */
const SIZES: [string, number][] = [["Small", 40], ["Medium", 60], ["Large", 80], ["Full", 100]];

export function SizeControl({ width, onChange }: { width?: number; onChange: (width: number | undefined) => void }) {
  const w = width ?? 100;
  return (
    <div className="size-control">
      <span className="label" style={{ margin: 0 }}>Size</span>
      <span className="toggle" role="group" aria-label="Picture size">
        {SIZES.map(([label, v]) => (
          <button key={label} type="button" aria-pressed={w === v} onClick={() => onChange(v === 100 ? undefined : v)}>{label}</button>
        ))}
      </span>
      <input type="range" min={20} max={100} step={5} value={w} aria-label="Picture width" onChange={(e) => onChange(Number(e.target.value) >= 100 ? undefined : Number(e.target.value))} />
      <span className="small" style={{ minWidth: 40 }}>{w}%</span>
    </div>
  );
}

/* Where a picture sits: its area, its size, and (when smaller) its alignment. */
export function PlacementControl({ value, onChange }: { value: ImagePlacement; onChange: (p: ImagePlacement) => void }) {
  const area = value.area ?? "wide";
  const align = value.align ?? "center";
  const small = (value.width ?? 100) < 100;
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="size-control">
        <span className="label" style={{ margin: 0 }}>Area</span>
        <span className="toggle" role="group" aria-label="Picture area">
          <button type="button" aria-pressed={area === "wide"} onClick={() => onChange({ ...value, area: undefined })}>Wide</button>
          <button type="button" aria-pressed={area === "text"} onClick={() => onChange({ ...value, area: "text" })}>Text column</button>
        </span>
        {small ? (
          <>
            <span className="label" style={{ margin: "0 0 0 8px" }}>Align</span>
            <span className="toggle" role="group" aria-label="Picture alignment">
              {(["left", "center", "right"] as const).map((a) => (
                <button key={a} type="button" aria-pressed={align === a} onClick={() => onChange({ ...value, align: a === "center" ? undefined : a })}>{a === "center" ? "Centre" : a[0].toUpperCase() + a.slice(1)}</button>
              ))}
            </span>
          </>
        ) : null}
      </div>
      <SizeControl width={value.width} onChange={(width) => onChange({ ...value, width })} />
      <span className="small" style={{ marginTop: -4 }}>
        {area === "wide" ? "Wide runs past the right edge of the text. Text column lines it up with the paragraphs." : "Lined up with the paragraphs."}
      </span>
    </div>
  );
}

/* Gallery: several pictures, uploaded together, in the order readers flip through them. */
function GalleryEditor({ block, onChange }: { block: GalleryBlock; onChange: Change<GalleryBlock> }) {
  const [busy, setBusy] = useState(0);
  const [err, setErr] = useState("");
  const [link, setLink] = useState("");
  const images = block.images;
  // Uploads finish one by one; keep the newest list so none overwrites another.
  const latest = useRef(images);
  useEffect(() => {
    latest.current = images;
  }, [images]);
  const set = (next: GalleryImage[]) => onChange({ images: next });
  const blank = (src: string): GalleryImage => ({ id: uid("g"), src, alt: "", caption: "", credit: "", creditUrl: "" });

  async function upload(files: File[]) {
    const list = files.filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    setErr("");
    setBusy(list.length);
    // Upload in order; each finished picture is added as it arrives.
    for (const f of list) {
      try {
        const src = await uploadImage(f);
        latest.current = [...latest.current, blank(src)];
        set(latest.current);
      } catch (e) {
        setErr(e instanceof Error ? e.message : "Upload failed");
      }
      setBusy((n) => n - 1);
    }
  }
  const patch = (i: number, p: Partial<GalleryImage>) => set(images.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const move = (i: number, d: number) => {
    const next = [...images];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    set(next);
  };

  return (
    <div
      className="stack"
      onPaste={(e) => {
        const files = Array.from(e.clipboardData.files);
        if (files.length) {
          e.preventDefault();
          void upload(files);
        }
      }}
    >
      <div className="row" style={{ flexWrap: "wrap" }}>
        <label className="btn btn-sm" style={{ minHeight: 36 }}>
          {busy ? `Uploading ${busy}...` : images.length ? "Add more pictures" : "Upload pictures"}
          <input type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,image/avif" className="sr-only" onChange={(e) => { void upload(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
        </label>
        <span className="small">Pick several at once, or paste screenshots here.</span>
      </div>
      <div className="row">
        <input className="field" placeholder="Or add a picture by link: https://..." value={link} onChange={(e) => setLink(e.target.value)} aria-label="Picture link" onKeyDown={(e) => { if (e.key === "Enter" && link.trim()) { e.preventDefault(); set([...images, blank(link.trim())]); setLink(""); } }} />
        <button type="button" className="btn btn-sm" disabled={!link.trim()} onClick={() => { set([...images, blank(link.trim())]); setLink(""); }}>Add</button>
      </div>
      {err ? <span style={{ color: "var(--red)", fontSize: 14 }}>{err}</span> : null}
      {images.length ? (
        <ol className="gallery-edit">
          {images.map((img, i) => (
            <li key={img.id} className="gallery-edit-item">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.src} alt="" className="gallery-edit-thumb" />
              <div className="stack" style={{ gap: 6, flex: 1, minWidth: 0 }}>
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <span className="small" style={{ fontWeight: 700 }}>{i + 1}{i < 3 ? " · shown in the mosaic" : ""}</span>
                  <span className="row" style={{ gap: 4 }}>
                    <button type="button" className="icon-btn" aria-label={`Move picture ${i + 1} earlier`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                    <button type="button" className="icon-btn" aria-label={`Move picture ${i + 1} later`} disabled={i === images.length - 1} onClick={() => move(i, 1)}>↓</button>
                    <button type="button" className="icon-btn" aria-label={`Remove picture ${i + 1}`} onClick={() => set(images.filter((_, j) => j !== i))}>×</button>
                  </span>
                </div>
                <input className="field" value={img.alt} placeholder="Describe the picture (for screen readers)" aria-label={`Picture ${i + 1} alt text`} onChange={(e) => patch(i, { alt: e.target.value })} />
                <input className="field" value={img.caption} placeholder="Caption in the viewer (optional)" aria-label={`Picture ${i + 1} caption`} onChange={(e) => patch(i, { caption: e.target.value })} />
                <CreditFields credit={img.credit} creditUrl={img.creditUrl} onChange={(p) => patch(i, p)} />
              </div>
            </li>
          ))}
        </ol>
      ) : null}
      <input className="field" value={block.caption} placeholder="Caption under the whole gallery (optional)" aria-label="Gallery caption" onChange={(e) => onChange({ caption: e.target.value })} />
      <CreditFields credit={block.credit} creditUrl={block.creditUrl} onChange={onChange} />
      <PlacementControl value={block} onChange={(p) => onChange({ width: p.width, area: p.area, align: p.align })} />
    </div>
  );
}

export function CreditFields({ credit, creditUrl, onChange }: { credit: string; creditUrl: string; onChange: (patch: { credit?: string; creditUrl?: string }) => void }) {
  return (
    <div className="row" style={{ flexWrap: "wrap" }}>
      <input className="field" style={{ flex: "1 1 200px" }} value={credit} placeholder="Credit, e.g. Jane Doe, via Wikimedia Commons" aria-label="Image credit" onChange={(e) => onChange({ credit: e.target.value })} />
      <input className="field" style={{ flex: "1 1 200px" }} value={creditUrl} placeholder="Source link" aria-label="Image source link" onChange={(e) => onChange({ creditUrl: e.target.value })} />
    </div>
  );
}

/* Options for Make the call / Check yourself --------------------------------- */

function OptionsEditor({ options, onChange }: { options: Option[]; onChange: (o: Option[]) => void }) {
  const set = (i: number, patch: Partial<Option>) => onChange(options.map((o, j) => (j === i ? { ...o, ...patch } : o)));
  return (
    <div className="stack">
      {options.map((o, i) => (
        <div key={o.id} className={`opt-edit${o.correct ? " best" : ""}`}>
          <div className="row" style={{ marginBottom: 6 }}>
            <b style={{ fontFamily: "var(--font-hand)", fontSize: 20, width: 20 }}>{"ABCDEF"[i]}</b>
            <input className="field" value={o.label} placeholder="Option" aria-label={`Option ${"ABCDEF"[i]}`} onChange={(e) => set(i, { label: e.target.value })} />
            <button type="button" className="icon-btn" aria-label="Remove option" disabled={options.length <= 2} onClick={() => onChange(options.filter((_, j) => j !== i))}>×</button>
          </div>
          <AutoText value={o.feedback} placeholder="What the reader sees after picking this" onChange={(v) => set(i, { feedback: v })} />
          <label className="small" style={{ display: "inline-flex", gap: 6, alignItems: "center", marginTop: 6, cursor: "pointer" }}>
            <input type="radio" checked={o.correct} onChange={() => onChange(options.map((x, j) => ({ ...x, correct: j === i })))} />
            This is the PM move
          </label>
        </div>
      ))}
      {options.length < 4 ? (
        <button type="button" className="linkbtn" style={{ alignSelf: "flex-start" }} onClick={() => onChange([...options, { id: uid("o"), label: "", feedback: "", correct: false }])}>
          + Add an option
        </button>
      ) : null}
    </div>
  );
}

/* Marked-up image: click the picture to drop a note ------------------------ */

function MarkupEditor({ block, onChange, local }: { block: Extract<Block, { type: "marked_up_image" }>; onChange: Change<Extract<Block, { type: "marked_up_image" }>>; local: boolean }) {
  const [moving, setMoving] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const setNote = (id: string, patch: Partial<Annotation>) => onChange({ notes: block.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)) });

  function onImageClick(e: React.MouseEvent) {
    const r = imgRef.current?.getBoundingClientRect();
    if (!r) return;
    const x = Math.round(((e.clientX - r.left) / r.width) * 1000) / 10;
    const y = Math.round(((e.clientY - r.top) / r.height) * 1000) / 10;
    if (moving) {
      setNote(moving, { x, y, side: x < 50 ? "left" : "right" });
      setMoving(null);
      return;
    }
    onChange({ notes: [...block.notes, { id: uid("n"), x, y, text: "", pen: "red", side: x < 50 ? "left" : "right" }] });
  }

  return (
    <div className="stack">
      <ImagePicker src={block.src} local={local} onChange={(src) => onChange({ src })} />
      {block.src ? (
        <>
          <p className="small" style={{ margin: 0 }}>
            {moving ? "Click the new spot for this note." : "Click on the picture where a note should point. Each click adds a note."}
          </p>
          <div className="markup-editor" onClick={onImageClick}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={imgRef} src={block.src} alt="" draggable={false} />
            {block.notes.map((n, i) => (
              <span key={n.id} className={`pin${moving === n.id ? " moving" : ""}`} style={{ left: `${n.x}%`, top: `${n.y}%`, background: n.pen === "red" ? "var(--red)" : "var(--blue)" }}>
                {i + 1}
              </span>
            ))}
          </div>
          {block.notes.map((n, i) => (
            <div key={n.id} className="opt-edit">
              <div className="row" style={{ marginBottom: 6 }}>
                <b style={{ width: 20 }}>{i + 1}</b>
                <AutoText value={n.text} placeholder="What should the reader notice here?" onChange={(v) => setNote(n.id, { text: v })} />
              </div>
              <div className="row" style={{ flexWrap: "wrap" }}>
                <PenToggle value={n.pen} onChange={(pen) => setNote(n.id, { pen })} />
                <span className="toggle" role="group" aria-label="Note side">
                  <button type="button" aria-pressed={n.side === "left"} onClick={() => setNote(n.id, { side: "left" })}>Left</button>
                  <button type="button" aria-pressed={n.side === "right"} onClick={() => setNote(n.id, { side: "right" })}>Right</button>
                </span>
                <button type="button" className="linkbtn" onClick={() => setMoving(moving === n.id ? null : n.id)}>{moving === n.id ? "Cancel move" : "Move point"}</button>
                <button type="button" className="linkbtn" style={{ color: "var(--red)" }} onClick={() => onChange({ notes: block.notes.filter((x) => x.id !== n.id) })}>Remove</button>
              </div>
            </div>
          ))}
        </>
      ) : null}
      <div className="row">
        <input className="field" value={block.alt} placeholder="Describe the picture (for screen readers)" aria-label="Alt text" onChange={(e) => onChange({ alt: e.target.value })} />
      </div>
      <input className="field" value={block.caption} placeholder="Caption (optional)" aria-label="Caption" onChange={(e) => onChange({ caption: e.target.value })} />
      <CreditFields credit={block.credit} creditUrl={block.creditUrl} onChange={onChange} />
    </div>
  );
}

/* Chart: type rows or paste from a spreadsheet ----------------------------- */

function ChartEditor({ block, onChange }: { block: Extract<Block, { type: "chart" }>; onChange: Change<Extract<Block, { type: "chart" }>> }) {
  const [paste, setPaste] = useState(false);
  const [raw, setRaw] = useState("");
  const setRow = (i: number, patch: Partial<{ label: string; value: number }>) => onChange({ rows: block.rows.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  return (
    <div className="stack">
      <input className="field" value={block.title} placeholder="Chart title, e.g. Why patients missed" aria-label="Chart title" onChange={(e) => onChange({ title: e.target.value })} />
      {block.rows.map((r, i) => (
        <div className="row" key={i}>
          <input className="field" value={r.label} placeholder="Label" aria-label={`Row ${i + 1} label`} onChange={(e) => setRow(i, { label: e.target.value })} />
          <input className="field" type="number" value={Number.isFinite(r.value) ? r.value : 0} aria-label={`Row ${i + 1} value`} style={{ width: 110 }} onChange={(e) => setRow(i, { value: Number(e.target.value) })} />
          <button type="button" className="icon-btn" aria-label="Remove row" disabled={block.rows.length <= 1} onClick={() => onChange({ rows: block.rows.filter((_, j) => j !== i) })}>×</button>
        </div>
      ))}
      <div className="row">
        <button type="button" className="linkbtn" onClick={() => onChange({ rows: [...block.rows, { label: "", value: 0 }] })}>+ Add a row</button>
        <button type="button" className="linkbtn" onClick={() => setPaste(!paste)}>Paste from a spreadsheet</button>
      </div>
      {paste ? (
        <div className="stack" style={{ gap: 6 }}>
          <AutoText value={raw} minRows={3} placeholder={"Couldn't reschedule\t34\nBooked too far ahead\t27"} onChange={setRaw} />
          <button
            type="button"
            className="btn btn-sm btn-dark"
            style={{ alignSelf: "flex-start", minHeight: 34 }}
            onClick={() => {
              const rows = raw
                .split(/\n/)
                .map((l) => l.split(/\t|,(?=[^,]*$)/))
                .filter((p) => p.length >= 2 && p[0].trim())
                .map((p) => ({ label: p[0].trim(), value: Number(p[1].replace(/[^0-9.-]/g, "")) || 0 }));
              if (rows.length) onChange({ rows });
              setPaste(false);
              setRaw("");
            }}
          >
            Use these rows
          </button>
        </div>
      ) : null}
      <input className="field" value={block.note} placeholder="Note under the chart, e.g. where the numbers come from" aria-label="Chart note" onChange={(e) => onChange({ note: e.target.value })} />
      <input className="field" value={block.sourceUrl} placeholder="Source link (optional)" aria-label="Chart source link" onChange={(e) => onChange({ sourceUrl: e.target.value })} />
    </div>
  );
}

/* Text: a plain writing area with a few formatting buttons ----------------- */

function TextEditor({ value, onChange, onSlash, autoFocus, placeholder = "Start writing, or type / to add a block" }: { value: string; onChange: (v: string) => void; onSlash?: () => void; autoFocus?: boolean; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);
  function wrap(before: string, after = before, placeholder = "text") {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const sel = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + sel + after + value.slice(e);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + sel.length);
    });
  }
  function linePrefix(prefix: string) {
    const el = ref.current;
    if (!el) return;
    const s = el.selectionStart;
    const lineStart = value.lastIndexOf("\n", s - 1) + 1;
    onChange(value.slice(0, lineStart) + prefix + value.slice(lineStart));
    requestAnimationFrame(() => el.focus());
  }
  return (
    <>
      <AutoText
        inputRef={ref}
        className="text-block"
        value={value}
        placeholder={placeholder}
        onChange={(v) => {
          if (v === "/" && value === "" && onSlash) onSlash();
          else onChange(v);
        }}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
            e.preventDefault();
            wrap("**");
          }
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "i") {
            e.preventDefault();
            wrap("*");
          }
        }}
      />
      <div className="fmt" aria-label="Formatting">
        <button type="button" onClick={() => linePrefix("## ")}>Heading</button>
        <button type="button" onClick={() => wrap("**")}><b>Bold</b></button>
        <button type="button" onClick={() => wrap("*")}><i>Italic</i></button>
        <button type="button" onClick={() => wrap("==")} style={{ background: "var(--highlighter)" }}>Highlight</button>
        <button type="button" onClick={() => linePrefix("- ")}>List</button>
        <button type="button" onClick={() => wrap("[", "](https://)", "link text")}>Link</button>
        <button type="button" onClick={() => linePrefix("> ")}>Quote</button>
      </div>
    </>
  );
}

/* Columns ------------------------------------------------------------------- */

const LAYOUTS: { value: ColumnsLayout; label: string; bars: number[] }[] = [
  { value: "halves", label: "2 equal", bars: [1, 1] },
  { value: "thirds", label: "3 equal", bars: [1, 1, 1] },
  { value: "wide-left", label: "Wide + narrow", bars: [2, 1] },
  { value: "wide-right", label: "Narrow + wide", bars: [1, 2] },
  { value: "narrow-left", label: "Slim + wide", bars: [1, 3] },
  { value: "narrow-right", label: "Wide + slim", bars: [3, 1] },
];
const LAYOUT_SPLIT: Partial<Record<ColumnsLayout, number>> = { halves: 50, "wide-left": 67, "wide-right": 33, "narrow-left": 25, "narrow-right": 75 };
const SHAPES: [ImageShape, string][] = [["original", "Original"], ["portrait", "3:4"], ["square", "1:1"], ["landscape", "4:3"], ["wide", "16:9"], ["circle", "Circle"]];

function ColumnsEditor({ block, onChange }: { block: ColumnsBlock; onChange: Change<ColumnsBlock> }) {
  const count = columnCount(block.layout);
  const shown = block.columns.slice(0, count);
  const hidden = block.columns.slice(count).filter((c) => c.markdown.trim() || c.image?.src).length;
  const setCol = (i: number, patch: Partial<Column>) => onChange({ columns: block.columns.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  function setLayout(layout: ColumnsLayout) {
    const cols = [...block.columns];
    while (cols.length < columnCount(layout)) cols.push(newColumn());
    onChange({ layout, columns: cols, split: undefined });
  }
  const split = count === 2 ? block.split ?? LAYOUT_SPLIT[block.layout] ?? 50 : null;
  const setImg = (i: number, patch: Partial<ColumnImage>) => setCol(i, { image: { ...block.columns[i].image!, ...patch } });
  const swap = (i: number, j: number) => {
    const cols = [...block.columns];
    [cols[i], cols[j]] = [cols[j], cols[i]];
    onChange({ columns: cols });
  };
  const tpl = split ? [split, 100 - split] : LAYOUTS.find((l) => l.value === block.layout)?.bars ?? [1, 1];
  return (
    <div className="stack cols-edit-wrap">
      <div className="row" style={{ flexWrap: "wrap", gap: 10 }}>
        <span className="toggle" role="group" aria-label="Column layout">
          {LAYOUTS.map((l) => (
            <button key={l.value} type="button" aria-pressed={block.layout === l.value} onClick={() => setLayout(l.value)} title={l.label}>
              <span className="layout-ico" aria-hidden="true">{l.bars.map((w, k) => <i key={k} style={{ flexGrow: w }} />)}</span>
              {l.label}
            </button>
          ))}
        </span>
        <span className="toggle" role="group" aria-label="Column style">
          <button type="button" aria-pressed={block.style === "plain"} onClick={() => onChange({ style: "plain" })}>Plain</button>
          <button type="button" aria-pressed={block.style === "cards"} onClick={() => onChange({ style: "cards" })}>Cards</button>
        </span>
        <span className="toggle" role="group" aria-label="Line columns up">
          <button type="button" aria-pressed={block.align !== "center"} onClick={() => onChange({ align: undefined })}>Align top</button>
          <button type="button" aria-pressed={block.align === "center"} onClick={() => onChange({ align: "center" })}>Centre</button>
        </span>
      </div>
      {split !== null ? (
        <div className="size-control">
          <span className="label" style={{ margin: 0 }}>Column widths</span>
          <input type="range" min={15} max={85} step={1} value={split} aria-label="Width of column 1" onChange={(e) => onChange({ split: Number(e.target.value) })} />
          <span className="small" style={{ minWidth: 70 }}>{split}% / {100 - split}%</span>
          {block.split !== undefined ? <button type="button" className="linkbtn" onClick={() => onChange({ split: undefined })}>Reset</button> : null}
        </div>
      ) : null}
      {hidden ? <span className="small">Column 3 is hidden in this layout. Switch to 3 equal to show it again.</span> : null}
      {/* The editor softens very uneven splits so a slim column still has room for its controls. */}
      <div className="cols-edit" style={{ gridTemplateColumns: tpl.map((w) => `minmax(0, ${Math.max(w, (tpl.reduce((a, b) => a + b, 0) * 0.4))}fr)`).join(" ") }}>
        {shown.map((c, i) => (
          <div key={c.id} className="col-edit">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span className="label" style={{ margin: 0 }}>Column {i + 1}</span>
              <span className="row" style={{ gap: 2 }}>
                <button type="button" className="icon-btn" aria-label={`Move column ${i + 1} left`} disabled={i === 0} onClick={() => swap(i, i - 1)}>←</button>
                <button type="button" className="icon-btn" aria-label={`Move column ${i + 1} right`} disabled={i === count - 1} onClick={() => swap(i, i + 1)}>→</button>
              </span>
            </div>
            {block.style === "cards" ? (
              <input className="field" value={c.label} placeholder="Label, e.g. Before" aria-label={`Column ${i + 1} label`} onChange={(e) => setCol(i, { label: e.target.value })} />
            ) : null}
            {c.image ? (
              <div className="stack" style={{ gap: 6 }}>
                <ImagePicker src={c.image.src} onChange={(src) => setCol(i, { image: { ...c.image!, src } })} />
                {c.image.src ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.image.src} alt="" className={`col-edit-thumb shape-${c.image.shape ?? "original"}`} />
                ) : null}
                <input className="field" value={c.image.alt} placeholder="Describe the picture" aria-label={`Column ${i + 1} image alt text`} onChange={(e) => setImg(i, { alt: e.target.value })} />
                <input className="field" value={c.image.caption} placeholder="Caption (optional)" aria-label={`Column ${i + 1} image caption`} onChange={(e) => setImg(i, { caption: e.target.value })} />
                <CreditFields credit={c.image.credit ?? ""} creditUrl={c.image.creditUrl ?? ""} onChange={(p) => setImg(i, p)} />
                <div className="size-control">
                  <span className="label" style={{ margin: 0 }}>Shape</span>
                  <span className="toggle" role="group" aria-label={`Column ${i + 1} image shape`}>
                    {SHAPES.map(([v, label]) => (
                      <button key={v} type="button" aria-pressed={(c.image!.shape ?? "original") === v} onClick={() => setImg(i, { shape: v === "original" ? undefined : v })}>{label}</button>
                    ))}
                  </span>
                </div>
                <SizeControl width={c.image.width} onChange={(width) => setImg(i, { width })} />
                <button type="button" className="linkbtn" style={{ alignSelf: "flex-start" }} onClick={() => setCol(i, { image: null })}>Remove image</button>
              </div>
            ) : (
              <button type="button" className="linkbtn" style={{ alignSelf: "flex-start" }} onClick={() => setCol(i, { image: { src: "", alt: "", caption: "" } })}>+ Add image</button>
            )}
            <TextEditor value={c.markdown} placeholder={`Write column ${i + 1}...`} onChange={(markdown) => setCol(i, { markdown })} />
          </div>
        ))}
      </div>
    </div>
  );
}

/* The form for each block type --------------------------------------------- */

export function BlockEditor({ block, onChange, local, onSlash, autoFocus }: { block: Block; onChange: (patch: Partial<Block>) => void; local: boolean; onSlash: () => void; autoFocus?: boolean }) {
  switch (block.type) {
    case "text":
      return <TextEditor value={block.markdown} onChange={(markdown) => onChange({ markdown })} onSlash={onSlash} autoFocus={autoFocus} />;
    case "columns":
      return <ColumnsEditor block={block} onChange={onChange as Change<ColumnsBlock>} />;
    case "margin_note":
      return (
        <div className="stack">
          <AutoText value={block.text} className="field" placeholder="A short handwritten aside" onChange={(text) => onChange({ text })} />
          <PenToggle value={block.pen} onChange={(pen) => onChange({ pen })} />
        </div>
      );
    case "callout":
      return (
        <div className="stack">
          <AutoText value={block.text} placeholder="The one idea to remember" onChange={(text) => onChange({ text })} />
          <span className="toggle" role="group" aria-label="Callout style">
            <button type="button" aria-pressed={block.tone === "highlight"} onClick={() => onChange({ tone: "highlight" })}>Yellow</button>
            <button type="button" aria-pressed={block.tone === "dark"} onClick={() => onChange({ tone: "dark" })}>Dark</button>
          </span>
        </div>
      );
    case "make_the_call": {
      const b = block as MakeTheCallBlock;
      return (
        <div className="stack">
          <Field label="The situation"><AutoText value={b.scenario} minRows={2} placeholder="Your biggest customer wants dark mode by Friday..." onChange={(scenario) => onChange({ scenario })} /></Field>
          <Field label="The question"><input className="field" value={b.question} onChange={(e) => onChange({ question: e.target.value })} /></Field>
          <span className="label" style={{ margin: 0 }}>Options and what each answer says back</span>
          <OptionsEditor options={b.options} onChange={(options) => onChange({ options })} />
        </div>
      );
    }
    case "check_yourself": {
      const b = block as CheckYourselfBlock;
      return (
        <div className="stack">
          <Field label="The question"><AutoText value={b.question} placeholder="A sales lead says..." onChange={(question) => onChange({ question })} /></Field>
          <OptionsEditor options={b.options} onChange={(options) => onChange({ options })} />
          <div className="opt-edit best">
            <span className="label">If they pick the PM move</span>
            <AutoText value={b.rightMessage} onChange={(rightMessage) => onChange({ rightMessage })} />
            <div className="row" style={{ marginTop: 6 }}>
              <input className="field" value={b.rightLinkLabel} placeholder="Button text" aria-label="Right answer button text" onChange={(e) => onChange({ rightLinkLabel: e.target.value })} />
              <input className="field" value={b.rightLinkHref} placeholder="/articles/next-article" aria-label="Right answer link" onChange={(e) => onChange({ rightLinkHref: e.target.value })} />
            </div>
          </div>
          <div className="opt-edit">
            <span className="label">If they pick something else</span>
            <AutoText value={b.wrongMessage} onChange={(wrongMessage) => onChange({ wrongMessage })} />
            <div className="row" style={{ marginTop: 6 }}>
              <input className="field" value={b.wrongLinkLabel} placeholder="Button text" aria-label="Other answer button text" onChange={(e) => onChange({ wrongLinkLabel: e.target.value })} />
              <input className="field" value={b.wrongLinkHref} placeholder="#section" aria-label="Other answer link" onChange={(e) => onChange({ wrongLinkHref: e.target.value })} />
            </div>
          </div>
        </div>
      );
    }
    case "marked_up_image":
      return <MarkupEditor block={block} onChange={onChange as Change<typeof block>} local={local} />;
    case "image":
      return (
        <div className="stack">
          <ImagePicker src={block.src} local={local} onChange={(src) => onChange({ src })} />
          <input className="field" value={block.alt} placeholder="Describe the picture (for screen readers)" aria-label="Alt text" onChange={(e) => onChange({ alt: e.target.value })} />
          <input className="field" value={block.caption} placeholder="Caption (optional)" aria-label="Caption" onChange={(e) => onChange({ caption: e.target.value })} />
          <CreditFields credit={block.credit} creditUrl={block.creditUrl} onChange={onChange} />
          <PlacementControl value={block} onChange={(p) => onChange({ width: p.width, area: p.area, align: p.align })} />
        </div>
      );
    case "gallery":
      return <GalleryEditor block={block} onChange={onChange as Change<GalleryBlock>} />;
    case "tip":
      return (
        <div className="stack">
          <div className="small" style={{ fontWeight: 700, color: "var(--red)" }}>TiP: one practical thing the reader can do at work this week</div>
          <input className="field" value={block.title} placeholder="Short title, e.g. Ask what it would let them do" aria-label="Tip title" onChange={(e) => onChange({ title: e.target.value })} />
          <AutoText value={block.text} minRows={2} placeholder="The tip, in one to three sentences" onChange={(text) => onChange({ text })} />
        </div>
      );
    case "stats":
      return (
        <div className="stack">
          {block.items.map((it, i) => (
            <div className="row" key={i}>
              <input className="field" style={{ width: 140 }} value={it.value} placeholder="5.2 billion" aria-label={`Number ${i + 1}`} onChange={(e) => onChange({ items: block.items.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) })} />
              <input className="field" value={it.label} placeholder="What it counts" aria-label={`Label ${i + 1}`} onChange={(e) => onChange({ items: block.items.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
              <button type="button" className="icon-btn" aria-label="Remove" disabled={block.items.length <= 1} onClick={() => onChange({ items: block.items.filter((_, j) => j !== i) })}>×</button>
            </div>
          ))}
          {block.items.length < 4 ? <button type="button" className="linkbtn" style={{ alignSelf: "flex-start" }} onClick={() => onChange({ items: [...block.items, { value: "", label: "" }] })}>+ Add a number</button> : null}
          <div className="row" style={{ flexWrap: "wrap" }}>
            <input className="field" style={{ flex: "1 1 200px" }} value={block.source} placeholder="Source name" aria-label="Source" onChange={(e) => onChange({ source: e.target.value })} />
            <input className="field" style={{ flex: "1 1 200px" }} value={block.sourceUrl} placeholder="Source link" aria-label="Source link" onChange={(e) => onChange({ sourceUrl: e.target.value })} />
          </div>
        </div>
      );
    case "timeline":
      return (
        <div className="stack">
          <input className="field" value={block.title} placeholder="Timeline title (optional)" aria-label="Timeline title" onChange={(e) => onChange({ title: e.target.value })} />
          {block.events.map((ev, i) => (
            <div key={i} className="opt-edit">
              <div className="row" style={{ marginBottom: 6 }}>
                <input className="field" style={{ width: 120 }} value={ev.date} placeholder="Jan 2007" aria-label={`Event ${i + 1} date`} onChange={(e) => onChange({ events: block.events.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)) })} />
                <input className="field" value={ev.title} placeholder="What happened" aria-label={`Event ${i + 1} title`} onChange={(e) => onChange({ events: block.events.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} />
                <button type="button" className="icon-btn" aria-label="Remove event" disabled={block.events.length <= 2} onClick={() => onChange({ events: block.events.filter((_, j) => j !== i) })}>×</button>
              </div>
              <AutoText value={ev.text} placeholder="One or two sentences" onChange={(v) => onChange({ events: block.events.map((x, j) => (j === i ? { ...x, text: v } : x)) })} />
              <label className="small" style={{ display: "inline-flex", gap: 6, alignItems: "center", marginTop: 6 }}>
                <input type="checkbox" checked={Boolean(ev.highlight)} onChange={(e) => onChange({ events: block.events.map((x, j) => (j === i ? { ...x, highlight: e.target.checked } : x)) })} />
                Highlight this moment
              </label>
            </div>
          ))}
          <div className="row">
            <button type="button" className="linkbtn" onClick={() => onChange({ events: [...block.events, { date: "", title: "", text: "" }] })}>+ Add an event</button>
            <button type="button" className="linkbtn" onClick={() => onChange({ events: [...block.events].reverse() })}>Reverse order</button>
          </div>
        </div>
      );
    case "sources":
      return (
        <div className="stack">
          {block.items.map((it, i) => (
            <div className="row" key={i}>
              <input className="field" value={it.label} placeholder="Publisher: title" aria-label={`Source ${i + 1}`} onChange={(e) => onChange({ items: block.items.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
              <input className="field" value={it.url} placeholder="https://" aria-label={`Source ${i + 1} link`} onChange={(e) => onChange({ items: block.items.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)) })} />
              <button type="button" className="icon-btn" aria-label="Remove source" disabled={block.items.length <= 1} onClick={() => onChange({ items: block.items.filter((_, j) => j !== i) })}>×</button>
            </div>
          ))}
          <button type="button" className="linkbtn" style={{ alignSelf: "flex-start" }} onClick={() => onChange({ items: [...block.items, { label: "", url: "" }] })}>+ Add a source</button>
        </div>
      );
    case "chart":
      return <ChartEditor block={block} onChange={onChange as Change<typeof block>} />;
    case "cause_arrows":
      return (
        <div className="stack">
          <Field label="The problem"><input className="field" value={block.problem} placeholder="Patients miss appointments" onChange={(e) => onChange({ problem: e.target.value })} /></Field>
          <span className="label" style={{ margin: 0 }}>Possible reasons (2 to 5)</span>
          <ListEditor items={block.reasons} min={2} max={5} placeholder="Reason" addLabel="Add a reason" onChange={(reasons) => onChange({ reasons })} />
        </div>
      );
    case "venn":
      return (
        <div className="stack">
          <input className="field" value={block.title} placeholder="Title, e.g. Where a PM sits" aria-label="Venn title" onChange={(e) => onChange({ title: e.target.value })} />
          {block.circles.map((c, i) => (
            <div key={i} className="opt-edit">
              <div className="row" style={{ marginBottom: 6 }}>
                <input className="field" value={c.label} placeholder={`Circle ${i + 1} name`} aria-label={`Circle ${i + 1} name`} onChange={(e) => onChange({ circles: block.circles.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                <button type="button" className="icon-btn" aria-label="Remove circle" disabled={block.circles.length <= 2} onClick={() => onChange({ circles: block.circles.filter((_, j) => j !== i) })}>×</button>
              </div>
              <AutoText value={c.detail} placeholder="Shown when the reader hovers this circle" onChange={(v) => onChange({ circles: block.circles.map((x, j) => (j === i ? { ...x, detail: v } : x)) })} />
            </div>
          ))}
          {block.circles.length < 3 ? <button type="button" className="linkbtn" style={{ alignSelf: "flex-start" }} onClick={() => onChange({ circles: [...block.circles, { label: "", detail: "" }] })}>+ Add a third circle</button> : null}
          <Field label="The middle (shown before anyone hovers)"><AutoText value={block.overlap} onChange={(overlap) => onChange({ overlap })} /></Field>
        </div>
      );
    case "cycle":
      return (
        <div className="stack">
          <input className="field" value={block.title} placeholder="Title, e.g. And then it starts again" aria-label="Cycle title" onChange={(e) => onChange({ title: e.target.value })} />
          <span className="label" style={{ margin: 0 }}>Steps, in order (3 to 6, keep each short)</span>
          <ListEditor items={block.steps} min={3} max={6} placeholder="Step" addLabel="Add a step" onChange={(steps) => onChange({ steps })} />
        </div>
      );
  }
}
