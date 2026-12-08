/**
 * URL Image Importer: Infinite Uploads notice after large uploads.
 *
 * Loaded on Media > Add New and the Media Library. Once uploads finish, asks
 * the server whether the admin has uploaded 100 MB or more in the last 24
 * hours; if so, shows one dismissible notice. The server decides whether it is
 * due and marks it shown, so it appears once per window.
 */
(function ($) {
	'use strict';

	var data = window.uimptrUploadUpsell;
	if (!data) {
		return;
	}

	var shown = false;

	function request(action) {
		var payload = { action: action };
		payload[data.nonceField] = data.nonce;
		return $.post(data.ajaxUrl, payload);
	}

	function render(notice) {
		if (!notice || shown) {
			return;
		}
		shown = true;

		// Text goes in with .text() so it is never parsed as HTML.
		var $notice = $('<div class="notice is-dismissible uimptr-upload-upsell"></div>');
		$('<span class="uimptr-upload-upsell__icon" aria-hidden="true"></span>')
			.append($('<img alt="" width="26" height="26" />').attr('src', notice.icon))
			.appendTo($notice);
		$('<p class="uimptr-upload-upsell__text"></p>')
			.append($('<strong></strong>').text(notice.headline))
			.append(document.createTextNode(notice.message))
			.appendTo($notice);
		var $actions = $('<div class="uimptr-upload-upsell__actions"></div>').appendTo($notice);
		$('<a class="uimptr-upload-upsell__cta" target="_blank" rel="noopener noreferrer"></a>')
			.attr('href', notice.url)
			.text(notice.cta)
			.appendTo($actions);
		$('<button type="button" class="uimptr-upload-upsell-dismiss"></button>')
			.text(notice.dismiss)
			.appendTo($actions);

		// Media Library has .wp-header-end; Media > Add New only has the heading.
		var $anchor = $('.wrap .wp-header-end').first();
		if (!$anchor.length) {
			$anchor = $('.wrap > h1').first();
		}
		if ($anchor.length) {
			$notice.insertAfter($anchor);
		} else {
			$notice.prependTo($('.wrap').first());
		}

		// Let WordPress add its close (X) button to the new notice.
		$(document).trigger('wp-updates-notice-added');
	}

	function check() {
		if (shown) {
			return;
		}
		request('uimptr_upload_upsell_status').done(function (response) {
			if (response && response.success && response.data) {
				render(response.data);
			}
		});
	}

	$(document).on('click', '.uimptr-upload-upsell-dismiss', function () {
		$(this).closest('.uimptr-upload-upsell').remove();
		request('uimptr_dismiss_upload_upsell');
	});

	$(function () {
		// Already due on page load, from uploads made elsewhere.
		render(data.notice);

		// Media Library and the media modal: the upload queue resets when uploads finish.
		if (window.wp && window.wp.Uploader && window.wp.Uploader.queue) {
			window.wp.Uploader.queue.on('reset', check);
		}

		// Media > Add New: plupload-handlers calls the global uploadComplete()
		// when a batch finishes, for classic uploads and for WordPress 7.2's
		// upload pipeline alike.
		if (typeof window.uploadComplete === 'function') {
			var uploadComplete = window.uploadComplete;
			window.uploadComplete = function () {
				var result = uploadComplete.apply(this, arguments);
				check();
				return result;
			};
		}
	});
})(jQuery);
