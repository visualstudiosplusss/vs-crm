import { Section } from "../ui/section";
import { button } from "../ui/styles";

export function LocationSection({ location }: { location: string }) {
  return (
    <Section title="Location">
      <p>{location}</p>
      <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`} target="_blank" rel="noreferrer" className={`${button("line")} mt-4`}>Open in Maps</a>
    </Section>
  );
}
