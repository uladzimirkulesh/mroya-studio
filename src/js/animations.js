import * as Animate from './animations/index';

/*-------------------------------------------------------
Magic Cursor (isolated, does not wait for window load)
-------------------------------------------------------*/
function initMagicCursor() {
	try {
		Animate.initMagicCursor();
	} catch ( error ) {
		// A broken GSAP/magic cursor must not stop other animations.
		console.error( error );
	}
}

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', initMagicCursor, { once: true } );
} else {
	initMagicCursor();
}

/*-------------------------------------------------------
Fire on window load
-------------------------------------------------------*/
window.addEventListener( 'load', () => {
	// Init Animations
	Animate.headerAnimations();
	Animate.footerAnimations();
	Animate.error404Animations();
	Animate.initGallery();
	Animate.pageArchive();
	Animate.pageContact();
	Animate.pageSingular();
	Animate.projectDescription();
	Animate.scrambleLinks();
	Animate.sectionAbout();
	Animate.sectionAwards();
	Animate.sectionClients();
	Animate.sectionContact();
	Animate.sectionCover();
	Animate.sectionHero();
	Animate.sectionHero2();
	Animate.sectionKeepReading();
	Animate.sectionMission();
	Animate.sectionServices();
	Animate.sectionRecentProjects();
	Animate.sectionRelatedProjects();
	Animate.sectionTeam();
	Animate.sectionTestimonials();
} );
