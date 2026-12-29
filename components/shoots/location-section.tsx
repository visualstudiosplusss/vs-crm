import { IconButton } from "../ui/icon-button";
import { Section } from "../ui/section";

export function LocationSection({ location }: { location: string }) {
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
  return (
    <Section title="Location" aside={<IconButton icon="pin" label="Open in Maps" href={map} />}>
      <p>{location}</p>
    </Section>
  );
}
