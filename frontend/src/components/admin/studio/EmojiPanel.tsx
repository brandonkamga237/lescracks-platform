// A short hand-picked set: a full emoji library would weigh more than the studio it serves,
// and the system keyboard already covers the rare ones.
const GROUPS: [string, string][] = [
  ['Humeurs', '🙂 😄 😅 😂 😉 😎 🤓 🤔 🤯 😬 🥲 🙃 🫠 😴'],
  ['Gestes', '👋 👍 👎 👏 🙌 🤝 💪 👀 👉 👇 ✍️ 🧠'],
  ['Repères', '✅ ❌ ⚠️ 🚨 💡 📌 🔎 ❓ 🎯 🔥 ⭐ 🚀 🎉 ➡️ 🔁'],
  ['Tech', '💻 📱 🖥️ ☁️ 🗄️ 📦 🐳 ⚙️ 🛠️ 🔒 🔑 🌍 📈 📉 💾 🧪 🐛 🤖'],
  ['Vie', '☕ 🛒 💸 ⏱️ 📚 📝 🏗️ 🏠 🚪 🐶 🐄'],
];

interface EmojiPanelProps {
  onPick: (emoji: string) => void;
}

export default function EmojiPanel({ onPick }: EmojiPanelProps) {
  return (
    <div id="studio-emojis" className="max-h-48 overflow-y-auto border-b border-line-soft bg-noir-900 px-4 py-2">
      {GROUPS.map(([name, emojis]) => (
        <div key={name} role="group" aria-label={name} className="flex items-start">
          <span className="label w-20 shrink-0 pt-2.5">{name}</span>
          <div className="flex min-w-0 flex-1 flex-wrap">
            {emojis.split(' ').map((emoji) => (
              <button key={emoji} type="button" onClick={() => onPick(emoji)} aria-label={`Insérer ${emoji}`}
                className="flex h-9 w-9 items-center justify-center rounded text-xl transition-colors hover:bg-noir-700">
                {emoji}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
