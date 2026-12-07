import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import {
  consoleTextarea,
  sdcHint,
  sdcKv,
  sdcKvItem,
  sdcLabel,
} from "../styles";

export function SandboxDetailEnvSection({
  envText,
  actionsDisabled,
  envDirtyRef,
  setEnvText,
  onClearFormError,
}: {
  envText: string;
  actionsDisabled: boolean;
  envDirtyRef: MutableRefObject<boolean>;
  setEnvText: Dispatch<SetStateAction<string>>;
  onClearFormError: () => void;
}) {
  return (
    <div className={sdcKv}>
      <div className={sdcKvItem}>
        <div className={sdcLabel}>环境变量</div>
        <textarea
          className={consoleTextarea}
          value={envText}
          disabled={actionsDisabled}
          rows={14}
          placeholder={"KEY=value\n# comment"}
          onChange={(e) => {
            envDirtyRef.current = true;
            setEnvText(e.target.value);
            onClearFormError();
          }}
        />
        <div className={sdcHint}>
          每行一个 KEY=VALUE，以 # 开头的行为注释。
        </div>
      </div>
    </div>
  );
}