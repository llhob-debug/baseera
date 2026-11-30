"use client";

import { useEffect, useId, useState } from "react";

type NotesBoxProps = {
  sectionTitle: string;
};

export default function NotesBox({ sectionTitle }: NotesBoxProps) {
  const [note, setNote] = useState("");

  const id = useId();
  const key = "baseera:notes:" + sectionTitle;
  const [message, setMessage] = useState("");
  useEffect(() => {
    try {
      setNote(localStorage.getItem(key) ?? "");
    } catch {
      setMessage("تعذّر فتح الملاحظات المحفوظة على هذا الجهاز.");
    }
  }, [key]);

  function saveNote() {
    try {
      if (note.trim()) localStorage.setItem(key, note);
      else localStorage.removeItem(key);
      setMessage(note.trim() ? "حُفظت الملاحظة على هذا الجهاز." : "لا توجد ملاحظة محفوظة.");
    } catch {
      setMessage("تعذّر الحفظ على هذا الجهاز. يمكنك نسخ الملاحظة.");
    }
  }

  return (
    <section className="mt-12 rounded-2xl border border-gray-700 bg-gray-900 p-6">
      <h3 id={id} className="text-lg font-semibold mb-3 text-gray-100">
         ملاحظاتي · {sectionTitle}
      </h3>

      <textarea
        aria-labelledby={id}
        value={note}
        onChange={(e) => { setNote(e.target.value); setMessage("تغييرات بانتظار الحفظ"); }}
        placeholder="اكتب ملاحظاتك الإيجابية أو السلبية حول هذا القسم..."
        className="
          w-full min-h-[120px] rounded-lg border
          bg-gray-800 border-gray-600
          text-gray-100 placeholder-gray-400
          px-4 py-3 text-sm
          outline-none focus:ring-2 focus:ring-blue-600
        "
      />

      <div className="mt-3 flex items-center justify-between">
        <span role="status" className="text-sm text-gray-300">
          {message || "تُحفظ ملاحظاتك في هذا المتصفح."}
        </span>

        <button
          type="button"
          onClick={saveNote}
          className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          حفظ الملاحظة
        </button>
      </div>
    </section>
  );
}
