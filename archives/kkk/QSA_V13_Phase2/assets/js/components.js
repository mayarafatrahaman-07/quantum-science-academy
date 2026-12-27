/*==========================================================
  QUANTUM SCIENCE ACADEMY
  COMPONENTS.JS V5
  PART 1
==========================================================*/

"use strict";

/*==========================================================
  COMPONENTS
==========================================================*/

const Components = {

    version: "5.0.0",

    initialized: false

};

/*==========================================================
  INIT
==========================================================*/

document.addEventListener(

    "DOMContentLoaded",

    initComponents

);

function initComponents(){

    if(Components.initialized) return;

    Components.initialized = true;

    dropdownMenu();

    tabs();

    tooltips();

    modalSystem();

    QSA.log.success(

        "Components V5 Started"

    );

}

/*==========================================================
  DROPDOWN
==========================================================*/

function dropdownMenu(){

    QSA.$$(".dropdown").forEach(dropdown=>{

        const button =

        QSA.$(".dropdown-toggle",dropdown);

        const menu =

        QSA.$(".dropdown-menu",dropdown);

        if(!button||!menu) return;

        QSA.on(button,"click",e=>{

            e.stopPropagation();

            QSA.$$(".dropdown-menu")

            .forEach(item=>{

                if(item!==menu){

                    item.classList.remove("show");

                }

            });

            menu.classList.toggle("show");

        });

    });

    QSA.on(document,"click",()=>{

        QSA.$$(".dropdown-menu")

        .forEach(menu=>{

            menu.classList.remove("show");

        });

    });

}

/*==========================================================
  TABS
==========================================================*/

function tabs(){

    QSA.$$(".tab-group").forEach(group=>{

        const buttons=

        QSA.$$(".tab-btn",group);

        const panels=

        QSA.$$(".tab-panel",group);

        buttons.forEach((button,index)=>{

            QSA.on(button,"click",()=>{

                buttons.forEach(btn=>

                    btn.classList.remove("active")

                );

                panels.forEach(panel=>

                    panel.classList.remove("active")

                );

                button.classList.add("active");

                panels[index]?.classList.add("active");

            });

        });

    });

}

/*==========================================================
  TOOLTIPS
==========================================================*/

function tooltips(){

    QSA.$$("[data-tooltip]")

    .forEach(item=>{

        item.setAttribute(

            "title",

            item.dataset.tooltip

        );

    });

}

/*==========================================================
  MODAL
==========================================================*/

function modalSystem(){

    QSA.$$("[data-modal]").forEach(button=>{

        QSA.on(button,"click",()=>{

            const modal=

            QSA.$(

                button.dataset.modal

            );

            modal?.classList.add("active");

            document.body.classList.add(

                "modal-open"

            );

        });

    });

    QSA.$$(".modal-close")

    .forEach(button=>{

        QSA.on(button,"click",()=>{

            button.closest(".modal")

            ?.classList.remove("active");

            document.body.classList.remove(

                "modal-open"

            );

        });

    });

}

/*==========================================================
  END PART 1
==========================================================*//*==========================================================
  QUANTUM SCIENCE ACADEMY
  COMPONENTS.JS V5
  PART 2
==========================================================*/

/*==========================================================
  TOAST NOTIFICATION
==========================================================*/

QSA.toast = function(message,type="success"){

    const toast = QSA.$("#toast");

    if(!toast) return;

    toast.textContent = message;

    toast.className = `toast show ${type}`;

    clearTimeout(toast.timer);

    toast.timer = setTimeout(()=>{

        toast.classList.remove("show");

    },3000);

};

/*==========================================================
  NOTIFICATION PANEL
==========================================================*/

function notificationPanel(){

    const button =

    QSA.$(".notification-btn");

    const panel =

    QSA.$(".notification-panel");

    if(!button || !panel) return;

    QSA.on(button,"click",e=>{

        e.stopPropagation();

        panel.classList.toggle("show");

    });

    QSA.on(document,"click",()=>{

        panel.classList.remove("show");

    });

}

/*==========================================================
  PROGRESS BAR
==========================================================*/

function progressBars(){

    QSA.$$(".progress-fill")

    .forEach(bar=>{

        const value =

        Number(

            bar.dataset.progress || 0

        );

        bar.style.width = "0%";

        requestAnimationFrame(()=>{

            bar.style.width = value + "%";

        });

    });

}

/*==========================================================
  SIMPLE SLIDER
==========================================================*/

function slider(){

    const slider =

    QSA.$(".slider");

    if(!slider) return;

    const slides =

    QSA.$$(".slide",slider);

    if(slides.length < 2) return;

    let index = 0;

    slides[0].classList.add("active");

    setInterval(()=>{

        slides[index]

        .classList.remove("active");

        index =

        (index+1)%slides.length;

        slides[index]

        .classList.add("active");

    },5000);

}

/*==========================================================
  LIVE SEARCH
==========================================================*/

function liveSearch(){

    const input =

    QSA.$("[data-search]");

    const items =

    QSA.$$("[data-search-item]");

    if(!input || !items.length) return;

    QSA.on(input,"input",()=>{

        const value =

        input.value

        .toLowerCase()

        .trim();

        items.forEach(item=>{

            item.style.display =

            item.textContent

            .toLowerCase()

            .includes(value)

            ? ""

            : "none";

        });

    });

}

/*==========================================================
  FAVORITE BUTTON
==========================================================*/

function favoriteButton(){

    QSA.$$("[data-favorite]")

    .forEach(button=>{

        QSA.on(button,"click",()=>{

            button.classList.toggle("active");

        });

    });

}

/*==========================================================
  INITIALIZE PART 2
==========================================================*/

notificationPanel();

progressBars();

slider();

liveSearch();

favoriteButton();

/*==========================================================
  END PART 2
==========================================================*//*==========================================================
  QUANTUM SCIENCE ACADEMY
  COMPONENTS.JS V5
  PART 3
==========================================================*/

/*==========================================================
  PASSWORD TOGGLE
==========================================================*/

function passwordToggle(){

    QSA.$$("[data-password-toggle]").forEach(button=>{

        QSA.on(button,"click",()=>{

            const input=QSA.$(

                button.dataset.passwordToggle

            );

            if(!input) return;

            input.type=

                input.type==="password"

                ? "text"

                : "password";

            button.classList.toggle(

                "active"

            );

        });

    });

}

/*==========================================================
  COPY BUTTON
==========================================================*/

function copyButtons(){

    QSA.$$("[data-copy]").forEach(button=>{

        QSA.on(button,"click",async()=>{

            const ok=

            await QSA.copy(

                button.dataset.copy

            );

            if(ok){

                QSA.toast(

                    "Copied Successfully"

                );

            }

        });

    });

}

/*==========================================================
  ESC CLOSE MODAL
==========================================================*/

function escCloseModal(){

    QSA.on(

        document,

        "keydown",

        e=>{

            if(e.key!=="Escape") return;

            QSA.$$(".modal.active")

            .forEach(modal=>{

                modal.classList.remove(

                    "active"

                );

            });

            document.body.classList.remove(

                "modal-open"

            );

        }

    );

}

/*==========================================================
  LOADING BUTTON
==========================================================*/

function loadingButtons(){

    QSA.$$("[data-loading]")

    .forEach(button=>{

        QSA.on(button,"click",()=>{

            if(button.disabled) return;

            button.disabled=true;

            const text=

            button.innerHTML;

            button.innerHTML=

            '<span class="spinner"></span> Loading...';

            setTimeout(()=>{

                button.innerHTML=text;

                button.disabled=false;

            },1500);

        });

    });

}

/*==========================================================
  ALERT
==========================================================*/

QSA.alert=function(

    message,

    type="info"

){

    QSA.toast(

        message,

        type

    );

};

/*==========================================================
  COMPONENT STATUS
==========================================================*/

Components.ready=true;

Components.version="5.0.0";

/*==========================================================
  INITIALIZE PART 3
==========================================================*/

passwordToggle();

copyButtons();

escCloseModal();

loadingButtons();

/*==========================================================
  READY
==========================================================*/

QSA.log.success(

    "Components V5 Ready"

);

console.table({

    Module:"Components",

    Version:"5.0.0",

    Status:"Ready"

});

/*==========================================================
  END OF COMPONENTS.JS V5
==========================================================*/
