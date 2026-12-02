"use client";

/**
 * Picking several rows — one gesture set:
 *  - a box pulled with the mouse across the page selects every row it grazes (grazes, not contains:
 *    a row is wider than any box a hand draws inside it), and keeps selecting while the page scrolls;
 *  - a click on the empty page clears the selection, Escape too;
 *  - anything interactive (links, buttons, fields, dialogs, the selection bar marked
 *    `data-keep-selection`) neither starts a box nor clears.
 * Listens on the window so the page margins count as "empty page", not only the list's card.
 */
import { useEffect, useRef, useState, type RefObject } from "react";

export type Box = { left: number; top: number; width: number; height: number };

const INERT = "a,button,input,textarea,select,label,nav,[role=dialog],[role=listbox],[role=menu],[data-keep-selection]";

function boxFrom(a: { x: number; y: number }, b: { x: number; y: number }): Box {
  return { left: Math.min(a.x, b.x), top: Math.min(a.y, b.y), width: Math.abs(a.x - b.x), height: Math.abs(a.y - b.y) };
}

function touches(r: DOMRect, b: Box): boolean {
  return r.left < b.left + b.width && r.right > b.left && r.top < b.top + b.height && r.bottom > b.top;
}

export function useMarqueeSelection({
  containerRef,
  itemAttribute,
  selected,
  onChange,
}: {
  containerRef: RefObject<HTMLElement | null>;
  /** Each selectable node carries its id in this attribute. */
  itemAttribute: string;
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
}): Box | null {
  const [box, setBox] = useState<Box | null>(null);
  const selectedRef = useRef(selected);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    selectedRef.current = selected;
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    const inert = (target: EventTarget | null) =>
      !(target instanceof Element) || !!target.closest(`${INERT},[${itemAttribute}]`);
    let drag: { origin: { x: number; y: number }; pointer: { x: number; y: number }; base: Set<string>; additive: boolean; moved: boolean } | null = null;
    let swallowClick = false;

    const apply = () => {
      if (!drag) return;
      const b = boxFrom({ x: drag.origin.x - window.scrollX, y: drag.origin.y - window.scrollY }, drag.pointer);
      if (!drag.moved && b.width < 5 && b.height < 5) return;
      drag.moved = true;
      window.getSelection()?.removeAllRanges();
      setBox(b);
      const hits = new Set(drag.additive ? drag.base : []);
      containerRef.current?.querySelectorAll<HTMLElement>(`[${itemAttribute}]`).forEach((el) => {
        const id = el.getAttribute(itemAttribute);
        if (id && touches(el.getBoundingClientRect(), b)) hits.add(id);
      });
      onChangeRef.current(hits);
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || e.pointerType !== "mouse" || inert(e.target)) return;
      drag = {
        origin: { x: e.clientX + window.scrollX, y: e.clientY + window.scrollY },
        pointer: { x: e.clientX, y: e.clientY },
        base: new Set(selectedRef.current),
        additive: e.shiftKey || e.metaKey || e.ctrlKey,
        moved: false,
      };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      drag.pointer = { x: e.clientX, y: e.clientY };
      apply();
    };
    const onUp = () => {
      if (drag?.moved) {
        swallowClick = true;
        window.setTimeout(() => (swallowClick = false), 0);
      }
      drag = null;
      setBox(null);
    };
    const onClick = (e: MouseEvent) => {
      if (swallowClick) {
        swallowClick = false;
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (!inert(e.target) && !(e.shiftKey || e.metaKey || e.ctrlKey) && selectedRef.current.size > 0) onChangeRef.current(new Set());
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && selectedRef.current.size > 0 && !document.querySelector("[role=dialog]")) onChangeRef.current(new Set());
    };

    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("scroll", apply, true);
    window.addEventListener("click", onClick, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("scroll", apply, true);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [containerRef, itemAttribute]);

  return box;
}
