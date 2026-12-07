import type { EditorView } from "@uiw/react-codemirror";
import { statementAtCursor } from "@/engine/sql/statement-at-cursor";
import { maskCommentsAndStrings } from "@/engine/sql/tokenizer";

/**
 * Query yang dijalankan dari editor: teks yang diseleksi bila ada, selain itu
 * statement (dipisah `;`) tempat kursor berada. Dengan begitu satu editor
 * boleh berisi beberapa query tanpa ditolak guard MULTIPLE_STATEMENTS.
 */
export function statementFromView(view: EditorView): string | undefined {
  const { state } = view;
  const { head, from, to } = state.selection.main;
  return statementAtCursor(state.doc.toString(), head, { start: from, end: to });
}

/**
 * Tambahkan `sql` sebagai query BARU di akhir editor tanpa menghapus query
 * lama. Query terakhir yang belum ditutup `;` diberi `;` lebih dulu supaya
 * keduanya tidak menyatu. `cursor` menunjuk akhir query baru, sehingga
 * Ctrl+Enter berikutnya langsung menjalankannya.
 */
export function appendStatement(doc: string, sql: string): { text: string; cursor: number } {
  const body = sql.trim();
  const head = doc.trimEnd();
  if (head.trim() === "") return { text: body, cursor: body.length };
  const masked = maskCommentsAndStrings(head).trimEnd();
  const needsTerminator = masked !== "" && !masked.endsWith(";");
  const text = `${head}${needsTerminator ? ";" : ""}\n\n${body}`;
  return { text, cursor: text.length };
}

/** Sisipkan nama tabel/kolom di posisi kursor (atau ganti seleksi), diberi spasi pemisah bila perlu. */
export function insertAtCursor(view: EditorView, name: string): void {
  const { from, to } = view.state.selection.main;
  const before = from > 0 ? view.state.sliceDoc(from - 1, from) : "";
  const insert = before === "" || /[\s(,.]/.test(before) ? name : ` ${name}`;
  view.dispatch({ changes: { from, to, insert }, selection: { anchor: from + insert.length }, scrollIntoView: true });
  view.focus();
}

/** Ganti seluruh isi editor lewat CodeMirror (agar bisa di-undo) dan letakkan kursor di `cursor`. */
export function replaceDoc(view: EditorView, text: string, cursor: number): void {
  view.dispatch({
    changes: { from: 0, to: view.state.doc.length, insert: text },
    selection: { anchor: cursor },
    scrollIntoView: true,
  });
  view.focus();
}
