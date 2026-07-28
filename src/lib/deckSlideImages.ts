import slide1 from "../assets/deck/slide1.webp";
import slide2 from "../assets/deck/slide2.webp";
import slide3 from "../assets/deck/slide3.webp";
import slide4 from "../assets/deck/slide4.webp";
import slide5 from "../assets/deck/slide5.webp";

/** Real screenshots of the investor deck's slides, in order — LibreOffice can't rasterize this
 *  sandbox's .pptx and a client-side pptx renderer failed on this deck too, so these come from
 *  screenshots the user provided directly. `null` for a slide falls back to the native HTML
 *  recreation in DeckCarousel until a screenshot for that slide is added. */
export const DECK_SLIDE_IMAGES: (string | null)[] = [
  slide1,
  slide2,
  slide3,
  slide4,
  slide5,
  null,
  null,
  null,
  null,
  null,
];
