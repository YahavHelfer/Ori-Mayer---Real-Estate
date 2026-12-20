import type { GetStaticProps } from 'next';
import PropertyCatalog from '../components/PropertyCatalog';
import { loadProperties } from '../lib/catalog';
import type { Property } from '../types';

type Props = { properties: Property[] };

export const getStaticProps: GetStaticProps<Props> = async () => ({
  props: { properties: await loadProperties('/sale') },
  revalidate: 600,
});

export default function Page({ properties }: Props) {
  return <PropertyCatalog properties={properties} path="/sales" title="נכסים למכירה" description="דירות ובתים למכירה בתל אביב והסביבה." />;
}
