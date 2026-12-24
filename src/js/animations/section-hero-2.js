/*-------------------------------------------------------
Section "Hero (style 2)"
-------------------------------------------------------*/
export function sectionHero2() {
	const sections = gsap.utils.toArray( '.section--hero-2' );

	sections.forEach( ( section ) => {
		const blockTitle = section.querySelector( '.section__block .wp-block-heading' );
		const blockText = section.querySelector( '.section__block p' );
		const footerElements = section.querySelectorAll( '.section__footer .wp-block-buttons, .section__footer p' );

		// Let's animate
		const tl = gsap.timeline( { delay: 0.3 } );

		if ( blockTitle ) {
			tl.set( blockTitle, { autoAlpha: 1 } );
		}

		if ( blockText ) {
			tl.set( blockText, { autoAlpha: 1 } );
		}

		// Text animations
		if ( blockTitle ) {
			tl.revealTextLinesMask( blockTitle );
		}

		if ( blockText ) {
			tl.revealTextLinesMask( blockText, '<0.42' );
		}

		if ( footerElements ) {
			tl.fadeInUp( footerElements, { stagger: 0 }, '<0.12' );
		}
	} );
}
