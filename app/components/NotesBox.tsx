"use client";

import { useState } from "react";

type NotesBoxProps = {
  sectionTitle: string;
};

export default function NotesBox({ sectionTitle }: NotesBoxProps) {
  const [note, setNote] = useState("");

  return (
    <section className="mt-12 rounded-2xl border border-gray-700 bg-gray-900 p-6">
      <h3 className="text-lg font-semibold mb-3 text-gray-100">
         {sectionTitle}
      </h3>

      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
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
        <span className="text-xs text-gray-400">
          هذه الملاحظات خاصة بك
        </span>

        <button
          type="button"
          className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          حفظ الملاحظة
        </button>
      </div>
    </section>
  );
}
