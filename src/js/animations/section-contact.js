/*-------------------------------------------------------
Section "Contact"
-------------------------------------------------------*/
export function sectionContact() {
	const sections = gsap.utils.toArray( '.section--contact' );

	sections.forEach( ( section ) => {
		const textPrimary = section.querySelector( '.text--primary' );
		const textSecondary = section.querySelector( '.text--secondary' );
		const button = section.querySelector( '.wp-block-buttons' );

		// Let's animate
		const tl = gsap.timeline( {
			scrollTrigger: {
				trigger: textPrimary,
				start: ScrollTrigger.defaults().start,
				toggleActions: 'play none none none',
				once: true,
			},
		} );

		if ( textPrimary ) {
			tl.set( textPrimary, { autoAlpha: 1 } );
		}

		if ( textSecondary ) {
			tl.set( textSecondary, { autoAlpha: 1 } );
		}

		// Text animations
		if ( textPrimary ) {
			tl.revealTextLinesMask( textPrimary );
		}

		if ( textSecondary ) {
			tl.revealTextLinesMask( textSecondary, '<0.42' );
		}

		if ( button ) {
			tl.fadeInUp( button, '<0.12' );
		}
	} );
}
