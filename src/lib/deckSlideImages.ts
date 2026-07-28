import slide1 from "../assets/deck/slide1.webp";
import slide2 from "../assets/deck/slide2.webp";
import slide3 from "../assets/deck/slide3.webp";
import slide4 from "../assets/deck/slide4.webp";
import slide6 from "../assets/deck/slide6.webp";
import slide7 from "../assets/deck/slide7.webp";
import slide8 from "../assets/deck/slide8.webp";
import slide9 from "../assets/deck/slide9.webp";
import slide10 from "../assets/deck/slide10.webp";

/** Real screenshots of the investor deck's slides, in order — LibreOffice can't rasterize this
 *  sandbox's .pptx and a client-side pptx renderer failed on this deck too, so these come from
 *  screenshots the user provided directly. The "Import" table slide (originally slide 5) was
 *  dropped, so slide5.webp isn't used here. */
export const DECK_SLIDE_IMAGES: (string | null)[] = [
  slide1,
  slide2,
  slide3,
  slide4,
  slide6,
  slide7,
  slide8,
  slide9,
  slide10,
];
