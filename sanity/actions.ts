import { useDocumentOperation, type DocumentActionComponent } from "sanity";

// One-click button on an order: marks it picked up (and records when),
// or undoes that if it was clicked by mistake. Publishes immediately.
export const MarkPickedUpAction: DocumentActionComponent = (props) => {
  const { patch, publish } = useDocumentOperation(props.id, props.type);
  const doc = (props.draft ?? props.published) as { pickup_status?: string } | null;
  const pickedUp = doc?.pickup_status === "picked_up";

  return {
    label: pickedUp ? "Undo picked up" : "Mark picked up",
    icon: () => (pickedUp ? "↩️" : "✅"),
    tone: pickedUp ? "default" : "positive",
    disabled: !doc,
    onHandle: () => {
      patch.execute(
        pickedUp
          ? [{ set: { pickup_status: "upcoming" } }, { unset: ["picked_up_at"] }]
          : [{ set: { pickup_status: "picked_up", picked_up_at: new Date().toISOString() } }]
      );
      publish.execute();
      props.onComplete();
    },
  };
};
