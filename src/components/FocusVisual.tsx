type FocusVisualProps = {
  kind: "software" | "testing" | "solutions";
};

export function FocusVisual({ kind }: FocusVisualProps) {
  if (kind === "software") {
    return (
      <div className="focus-visual focus-visual--software">
        <div className="focus-visual__grid" />
        <div className="focus-visual__panel focus-visual__panel--a" />
        <div className="focus-visual__panel focus-visual__panel--b" />
        <div className="focus-visual__code">
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>
    );
  }

  if (kind === "testing") {
    return (
      <div className="focus-visual focus-visual--testing">
        <div className="focus-visual__rings">
          <i />
          <i />
          <i />
        </div>
        <div className="focus-visual__checks">
          <span />
          <span />
          <span />
        </div>
      </div>
    );
  }

  return (
    <div className="focus-visual focus-visual--solutions">
      <div className="focus-visual__nodes">
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className="focus-visual__arcs" />
    </div>
  );
}
