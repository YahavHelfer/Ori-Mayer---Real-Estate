import type { GetStaticProps } from 'next';
import PropertyCatalog from '../components/PropertyCatalog';
import { loadProperties } from '../lib/catalog';
import type { Property } from '../types';

type Props = { properties: Property[] };

export const getStaticProps: GetStaticProps<Props> = async () => ({
  props: { properties: await loadProperties('/sold') },
  revalidate: 600,
});

export default function Page({ properties }: Props) {
  return <PropertyCatalog properties={properties} path="/sold" title="נכסים שנמכרו והושכרו" description="מבחר מעסקאות המשרד בתל אביב והסביבה." />;
}
