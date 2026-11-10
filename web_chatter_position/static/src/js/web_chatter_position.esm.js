/*
    Copyright 2023 Camptocamp SA (https://www.camptocamp.com).
    License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl).
*/

import {FormCompiler} from "@web/views/form/form_compiler";
import {FormRenderer} from "@web/views/form/form_renderer";
import {patch} from "@web/core/utils/patch";
import {setAttributes} from "@web/core/utils/xml";

// The position comes from the user's "chatter_position" field, written into the
// page head by views/web.xml. "auto" leaves the core behaviour untouched.
const getPosition = () => odoo.web_chatter_position;

patch(FormRenderer.prototype, {
    /**
     * Core 20 decides the layout in mailLayout(); only move the chatter between
     * the "side" and "bottom" outcomes. Layouts with an attachment viewer next to
     * the form ("COMBO") already place the chatter at the bottom and stay as is.
     * @override
     */
    mailLayout() {
        const layout = super.mailLayout(...arguments);
        if (getPosition() === "bottom") {
            if (layout === "SIDE_CHATTER") {
                return "BOTTOM_CHATTER";
            }
            if (layout === "EXTERNAL_COMBO_XXL") {
                return "EXTERNAL_COMBO";
            }
        } else if (getPosition() === "sided") {
            if (layout === "BOTTOM_CHATTER") {
                return "SIDE_CHATTER";
            }
            if (layout === "EXTERNAL_COMBO") {
                return "EXTERNAL_COMBO_XXL";
            }
        }
        return layout;
    },
});

patch(FormCompiler.prototype, {
    /**
     * @override
     */
    compile(node, params) {
        const res = super.compile(node, params);
        if (getPosition() !== "bottom" || res.querySelector(".o_attachment_preview")) {
            return res;
        }
        const formSheetBgXml = res.querySelector(".o_form_sheet_bg");
        if (formSheetBgXml && res.querySelector(".o-mail-Form-chatter")) {
            // Full width form view when the chatter is forced to the bottom
            formSheetBgXml.classList.add("o_fullwidth");
        }
        return res;
    },
    /**
     * The core stacks form and chatter in a column only below the XXL screen
     * size; the manual positions override that choice on every screen size.
     * @override
     */
    compileForm(el, params) {
        const form = super.compileForm(el, params);
        const position = getPosition();
        const hasAttachmentPreview = Boolean(el.querySelector(".o_attachment_preview"));
        if (
            !form.querySelector(".o_form_sheet_bg") ||
            (position === "bottom" && hasAttachmentPreview) ||
            !["bottom", "sided"].includes(position)
        ) {
            return form;
        }
        const layoutClasses = position === "bottom" ? "flex-column" : "flex-nowrap h-100";
        const tAttfClass = form.getAttribute("t-attf-class") || "";
        setAttributes(form, {
            "t-attf-class": tAttfClass.replace(
                /\{\{[^}]*"flex-column"[^}]*\}\}/,
                layoutClasses
            ),
        });
        return form;
    },
});
