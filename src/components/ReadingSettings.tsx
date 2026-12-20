import { patchSettings, useSettings, type ReaderFont, type ReaderWidth } from "../lib/settings";

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; text: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-soft p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`h-8 rounded-full text-xs transition-all duration-300 ${
            value === o.value ? "bg-bg text-fg shadow-sm" : "text-muted hover:text-fg"
          }`}
        >
          {o.text}
        </button>
      ))}
    </div>
  );
}

/** 阅读偏好面板：文章页的 Aa 弹层与 About 页共用 */
export function ReadingSettings() {
  const s = useSettings();
  return (
    <div className="space-y-5 text-sm">
      <div className="space-y-2">
        <p className="text-xs text-faint">正文字体</p>
        <Segmented<ReaderFont>
          label="正文字体"
          value={s.font}
          onChange={(font) => patchSettings({ font })}
          options={[
            { value: "sans", text: "无衬线" },
            { value: "serif", text: "衬线" },
          ]}
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="reader-size" className="flex justify-between text-xs text-faint">
          <span>字号</span>
          <span className="tabular-nums text-fg">{s.size}px</span>
        </label>
        <input
          id="reader-size"
          type="range"
          min={15}
          max={22}
          step={1}
          value={s.size}
          onChange={(e) => patchSettings({ size: Number(e.target.value) })}
          className="w-full"
        />
      </div>
      <div className="space-y-2">
        <p className="text-xs text-faint">行宽</p>
        <Segmented<ReaderWidth>
          label="行宽"
          value={s.width}
          onChange={(width) => patchSettings({ width })}
          options={[
            { value: "narrow", text: "窄" },
            { value: "normal", text: "中" },
            { value: "wide", text: "宽" },
          ]}
        />
      </div>
      <label className="flex cursor-pointer items-center justify-between gap-4">
        <span>
          <span className="block">光标光晕</span>
          <span className="block text-xs text-faint">跟随鼠标的呼吸圈（仅鼠标设备）</span>
        </span>
        <input
          type="checkbox"
          role="switch"
          checked={s.halo}
          onChange={(e) => patchSettings({ halo: e.target.checked })}
          className="size-4"
        />
      </label>
    </div>
  );
}
