export function Alert({
  variant,
  messages,
}: {
  variant: "error" | "success";
  messages: string | string[];
}) {
  const items = Array.isArray(messages) ? messages : [messages];

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={`rounded-md p-3 text-sm ${
        variant === "error" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-800"
      }`}
    >
      {items.length === 1 ? (
        items[0]
      ) : (
        <ul className="list-inside list-disc space-y-1">
          {items.map((message, index) => (
            <li key={`${message}-${index}`}>{message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
