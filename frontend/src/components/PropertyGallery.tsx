import Lightbox from 'yet-another-react-lightbox';
import Zoom from 'yet-another-react-lightbox/plugins/zoom';
import Thumbnails from 'yet-another-react-lightbox/plugins/thumbnails';

interface Props {
  slides: { src: string }[];
  index: number;
  close: () => void;
  setIndex: (index: number) => void;
}

export default function PropertyGallery({ slides, index, close, setIndex }: Props) {
  return <Lightbox open close={close} slides={slides} index={index} plugins={[Zoom, Thumbnails]}
    on={{ view: ({ index: currentIndex }) => setIndex(currentIndex) }} />;
}
