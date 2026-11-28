import { useDocumentOperation, type DocumentActionComponent } from "sanity";

type OrderDoc = { pickup_status?: string; prepared?: boolean } | null;

// One-click button on an order: marks it picked up (and records when),
// or undoes that if it was clicked by mistake. Publishes immediately.
export const MarkPickedUpAction: DocumentActionComponent = (props) => {
  const { patch, publish } = useDocumentOperation(props.id, props.type);
  const doc = (props.draft ?? props.published) as OrderDoc;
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

// One-click toggle for "Order prepared?". Publishes immediately.
export const MarkPreparedAction: DocumentActionComponent = (props) => {
  const { patch, publish } = useDocumentOperation(props.id, props.type);
  const doc = (props.draft ?? props.published) as OrderDoc;
  const prepared = doc?.prepared === true;

  return {
    label: prepared ? "Undo prepared" : "Mark prepared",
    icon: () => (prepared ? "↩️" : "📦"),
    disabled: !doc,
    onHandle: () => {
      patch.execute([{ set: { prepared: !prepared } }]);
      publish.execute();
      props.onComplete();
    },
  };
};
