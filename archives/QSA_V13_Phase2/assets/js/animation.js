/*==========================================================
  QUANTUM SCIENCE ACADEMY
  ANIMATION.JS V5
  PART 1
==========================================================*/

"use strict";

/*==========================================================
  ANIMATION
==========================================================*/

const Animation = {

    version: "5.0.0",

    initialized: false

};

/*==========================================================
  INIT
==========================================================*/

document.addEventListener(

    "DOMContentLoaded",

    initAnimation

);

function initAnimation(){

    if(Animation.initialized) return;

    Animation.initialized = true;

    heroFloat();

    revealElements();

    cardHover();

    floatingCards();

    QSA.log.success(

        "Animation V5 Started"

    );

}

/*==========================================================
  HERO FLOAT
==========================================================*/

function heroFloat(){

    const hero =

    QSA.$(".hero-image img");

    if(!hero) return;

    hero.animate(

        [

            {

                transform:"translateY(0px)"

            },

            {

                transform:"translateY(-15px)"

            },

            {

                transform:"translateY(0px)"

            }

        ],

        {

            duration:4000,

            iterations:Infinity,

            easing:"ease-in-out"

        }

    );

}

/*==========================================================
  SCROLL REVEAL
==========================================================*/

function revealElements(){

    const items =

    QSA.$$(

        "[data-reveal]"

    );

    if(!items.length) return;

    const observer =

    new IntersectionObserver(

        entries=>{

            entries.forEach(entry=>{

                if(!entry.isIntersecting) return;

                entry.target.classList.add(

                    "revealed"

                );

                observer.unobserve(

                    entry.target

                );

            });

        },

        {

            threshold:0.15

        }

    );

    items.forEach(item=>{

        observer.observe(item);

    });

}

/*==========================================================
  CARD HOVER
==========================================================*/

function cardHover(){

    QSA.$$(

        ".feature-card,.course-card,.faculty-card,.testimonial-card"

    ).forEach(card=>{

        QSA.on(card,"mouseenter",()=>{

            card.classList.add(

                "hover"

            );

        });

        QSA.on(card,"mouseleave",()=>{

            card.classList.remove(

                "hover"

            );

        });

    });

}

/*==========================================================
  FLOATING CARDS
==========================================================*/

function floatingCards(){

    QSA.$$(".floating-card")

    .forEach((card,index)=>{

        card.style.animationDelay =

        `${index*0.3}s`;

    });

}

/*==========================================================
  END PART 1
==========================================================*//*==========================================================
  QUANTUM SCIENCE ACADEMY
  ANIMATION.JS V5
  PART 2
==========================================================*/

/*==========================================================
  MOUSE PARALLAX
==========================================================*/

function mouseParallax(){

    const hero = QSA.$(".hero");

    if(!hero) return;

    QSA.on(document,"mousemove",

        QSA.throttle(event=>{

            const x =

            (event.clientX/window.innerWidth-.5)*20;

            const y =

            (event.clientY/window.innerHeight-.5)*20;

            hero.style.backgroundPosition=

            `${50+x}% ${50+y}%`;

        },16)

    );

}

/*==========================================================
  HERO TILT
==========================================================*/

function heroTilt(){

    const hero =

    QSA.$(".hero-image");

    if(!hero) return;

    QSA.on(hero,"mousemove",event=>{

        const rect=

        hero.getBoundingClientRect();

        const x=

        event.clientX-rect.left;

        const y=

        event.clientY-rect.top;

        const rotateX=

        -(y-rect.height/2)/18;

        const rotateY=

        (x-rect.width/2)/18;

        hero.style.transform=

        `perspective(1000px)
         rotateX(${rotateX}deg)
         rotateY(${rotateY}deg)`;

    });

    QSA.on(hero,"mouseleave",()=>{

        hero.style.transform="";

    });

}

/*==========================================================
  MAGNETIC BUTTON
==========================================================*/

function magneticButtons(){

    QSA.$$(".primary-btn,.login-btn")

    .forEach(button=>{

        QSA.on(button,"mousemove",event=>{

            const rect=

            button.getBoundingClientRect();

            const x=

            event.clientX-rect.left-

            rect.width/2;

            const y=

            event.clientY-rect.top-

            rect.height/2;

            button.style.transform=

            `translate(${x*.12}px,${y*.12}px)`;

        });

        QSA.on(button,"mouseleave",()=>{

            button.style.transform="";

        });

    });

}

/*==========================================================
  FLOATING BLOBS
==========================================================*/

function floatingBlobs(){

    QSA.$$(".blob")

    .forEach((blob,index)=>{

        blob.animate(

            [

                {

                    transform:

                    "translateY(0)"

                },

                {

                    transform:

                    "translateY(-20px)"

                },

                {

                    transform:

                    "translateY(0)"

                }

            ],

            {

                duration:

                4500+index*1000,

                iterations:Infinity,

                easing:"ease-in-out"

            }

        );

    });

}

/*==========================================================
  COUNTER POP
==========================================================*/

function counterPop(){

    QSA.$$(".stat-card")

    .forEach(card=>{

        QSA.on(card,"mouseenter",()=>{

            card.animate(

                [

                    {

                        transform:

                        "scale(1)"

                    },

                    {

                        transform:

                        "scale(1.05)"

                    },

                    {

                        transform:

                        "scale(1)"

                    }

                ],

                {

                    duration:300

                }

            );

        });

    });

}

/*==========================================================
  INITIALIZE PART 2
==========================================================*/

mouseParallax();

heroTilt();

magneticButtons();

floatingBlobs();

counterPop();

/*==========================================================
  END PART 2
==========================================================*//*==========================================================
  QUANTUM SCIENCE ACADEMY
  ANIMATION.JS V5
  PART 3
==========================================================*/

/*==========================================================
  STAGGER ANIMATION
==========================================================*/

function staggerAnimation(){

    QSA.$$("[data-stagger]").forEach(

        (item,index)=>{

            item.style.transitionDelay=

            `${index*80}ms`;

        }

    );

}

/*==========================================================
  PAGE FADE
==========================================================*/

function pageFade(){

    document.body.classList.add(

        "page-ready"

    );

}

/*==========================================================
  SCROLL INDICATOR
==========================================================*/

function scrollIndicator(){

    const indicator=

    QSA.$(".scroll-indicator");

    if(!indicator) return;

    QSA.on(

        window,

        "scroll",

        QSA.throttle(()=>{

            const total=

            document.documentElement.scrollHeight-

            window.innerHeight;

            const percent=

            (window.scrollY/total)*100;

            indicator.style.transform=

            `scaleX(${percent/100})`;

        },16)

    );

}

/*==========================================================
  BUTTON GLOW
==========================================================*/

function buttonGlow(){

    QSA.$$(".primary-btn,.login-btn")

    .forEach(button=>{

        QSA.on(button,"mousemove",event=>{

            const rect=

            button.getBoundingClientRect();

            button.style.setProperty(

                "--mouse-x",

                `${event.clientX-rect.left}px`

            );

            button.style.setProperty(

                "--mouse-y",

                `${event.clientY-rect.top}px`

            );

        });

    });

}

/*==========================================================
  REDUCED MOTION
==========================================================*/

function reducedMotion(){

    if(

        window.matchMedia(

            "(prefers-reduced-motion: reduce)"

        ).matches

    ){

        document.documentElement.classList.add(

            "reduce-motion"

        );

    }

}

/*==========================================================
  PERFORMANCE
==========================================================*/

Animation.ready=true;

Animation.version="5.0.0";

/*==========================================================
  INITIALIZE PART 3
==========================================================*/

staggerAnimation();

pageFade();

scrollIndicator();

buttonGlow();

reducedMotion();

/*==========================================================
  READY
==========================================================*/

QSA.log.success(

    "Animation V5 Ready"

);

console.table({

    Module:"Animation",

    Version:"5.0.0",

    Status:"Ready"

});

/*==========================================================
  END OF ANIMATION.JS V5
==========================================================*/