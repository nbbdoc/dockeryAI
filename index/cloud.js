// cloud.js - index script file for menu and page functions. 
// It contains the logic for the FAB and Sidebar interactivity.
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

function getGeminiApiKey() {
    return localStorage.getItem('geminiApiKey') || '';
}

var currentSidebarSelection = -1;

// Single source of truth for app information
const APP_REGISTRY = {
	apps: {
		camera: {
			title: "Camera",
			items: [
				{ name: "Motion", path: "apps/camera/motion/index.html", description: "Motion detection" },
				{ name: "QuickCam", path: "apps/camera/quickcam/index.html", description: "QuickCam Camera " },
				{ name: "QR Handshake", path: "apps/camera/qr-handshake/index.html", description: "QR handshake" },
				{ name: "QR Ticket", path: "apps/camera/qr-ticket/index.html", description: "QR ticket" }
			]
		},
		touch: {
			title: "Touch",
			items: [
				{ name: "POS", path: "apps/touch/pos/index.html", description: "Point of Sale " }
			]
		},
		speech: {
			title: "Speech",
			items: [
				{ name: "SpeakOS", path: "apps/speech/speakos/index.html", description: "speakOS speech" }
			]
		},
		
		location: {
			title: "Location",
			items: [
				{ name: "Network", path: "apps/location/pluscoda/index.html", description: "Network location" }
			]
		}
	},
	pages: [
		{ name: "Starry", path: "pages/starry/starry.html", description: "Starry" },
		{ name: "Clear Data", path: "index/clear.html", description: "Clear data" }
	],
	config: [
		{ name: "Settings", path: "#config", description: "Settings", hash: "config" }
	],
	// Helper functions to get app information
	getAllApps: function() {
		let allApps = [];
		// Add categorized apps
		Object.values(this.apps).forEach(category => {
			if (Array.isArray(category)) {
				allApps = allApps.concat(category);
			} else if (category.items) {
				allApps = allApps.concat(category.items);
			}
		});
		// Add pages
		allApps = allApps.concat(this.pages);
		// Add config
		allApps = allApps.concat(this.config);
		return allApps;
	},
	getAppByName: function(name) {
		const allApps = this.getAllApps();
		return allApps.find(app => 
			app.name.toLowerCase() === name.toLowerCase() || 
			app.path.toLowerCase().includes(name.toLowerCase())
		);
	},
	getSearchContext: function() {
		let context = "You are a helpful AI assistant for dockeryAI. You have access to the following apps and pages:\n\n";
		
		// Add apps
		context += "Apps:\n";
		Object.entries(this.apps).forEach(([key, category]) => {
			if (Array.isArray(category)) {
				category.forEach(app => {
					context += `- ${app.name}: ${app.path} - ${app.description}\n`;
				});
			} else if (category.items) {
				category.items.forEach(app => {
					context += `- ${app.name}: ${app.path} - ${app.description}\n`;
				});
			}
		});
		
		// Add pages
		context += "\nPages:\n";
		this.pages.forEach(page => {
			context += `- ${page.name}: ${page.path} - ${page.description}\n`;
		});
		
		// Add config
		context += "\nConfig:\n";
		this.config.forEach(config => {
			context += `${config.name}: ${config.path} - ${config.description}\n`;
		});
		
		// Add search examples
		context += "\nBased on the user's query, suggest the appropriate action.\n\n";
		context += "IMPORTANT: When the user wants to open an app or page, you MUST respond with exactly \"OPEN: [path]\" where [path] is the full path from the list above.\n\n";
		context += "Examples:\n";
		
		// Generate examples from actual apps
		const exampleApps = ["QR Handshake", "QR Ticket", "Motion", "QuickCam", "POS", "SpeakOS", "Starry"];
		exampleApps.forEach(appName => {
			const app = this.getAppByName(appName);
			if (app) {
				const cleanName = appName.toLowerCase().replace(' ', '');
				context += `- If user says open ${appName.toLowerCase()} → respond OPEN: ${app.path}\n`;
			}
		});
		
		context += "If it is a general question, answer it normally. If it is about notes or workspace features, suggest opening workspace.";
		
		return context;
	}
 };

var currentMenuIndex = -1;
var menuItems = [];
var openedByKeyboard = false;

function updateMenuSelection() {
	$(".sidebar-menu .selected").removeClass("selected");
	if (currentMenuIndex >= 0 && menuItems[currentMenuIndex]) {
		$(menuItems[currentMenuIndex]).addClass("selected");
	}
}

function populateMenuItems() {
	menuItems = [];
	$(".sidebar-menu .menu-category:visible, .sidebar-menu .menu-item:visible").each(function() {
		menuItems.push(this);
	});
	if (currentMenuIndex >= menuItems.length) {
		currentMenuIndex = menuItems.length - 1;
	}
	if (currentMenuIndex < 0 && menuItems.length > 0) {
		currentMenuIndex = 0;
	}
	updateMenuSelection();
}

$(function() {
			App.init();
});
var App = {
			init: function() {
						$(".html").removeClass("visible");
						$(".html.welcome").addClass("visible");
						App.title("dockeryAI");
						this.datetime(), 						this.side.nav(), this.side.keyboard(), this.search.bar(), this.navigation(), this.hyperlinks(), this.config.load(), this.config.bind(), this.askai.bind(), setInterval("App.datetime();", 1e3)
			},
			generateConfigHtml: function() {
				return '<h2>Config</h2>' +
					'<div class="accordion">' +
						'<div class="accordion-item">' +
							'<div class="accordion-header" data-accordion="ui">' +
								'<span class="accordion-title">UI</span>' +
								'<span class="accordion-icon">▼</span>' +
							'</div>' +
							'<div class="accordion-content" id="ui-accordion">' +
								// FIX: Separating the text label and the control element into two siblings within .config-item
								'<div class="config-item"><label for="dark-mode">Dark Mode</label><label class="switch"><input type="checkbox" id="dark-mode"><span class="slider"></span></label></div>' +
								'<div class="config-item"><label for="bg-color">Background Color</label><input type="color" id="bg-color" value="#008080"></div>' +
								// FIX: Separating the text label and the control element (transparency selector)
								'<div class="config-item"><label>Transparency</label><div class="transparency-selector"><span class="option" data-value="0.2">-</span><span class="option" data-value="0.4"></span><span class="option" data-value="0.6"></span><span class="option" data-value="0.8"></span><span class="option" data-value="1">+</span></div></div>' +
							'</div>' +
						'</div>' +
						'<div class="accordion-item">' +
							'<div class="accordion-header" data-accordion="keyboard">' +
								'<span class="accordion-title">Keyboard Shortcuts</span>' +
								'<span class="accordion-icon">▼</span>' +
							'</div>' +
							'<div class="accordion-content" id="keyboard-accordion">' +
								'<div class="keyboard-info">Keyboard shortcuts use Ctrl + key combination</div>' +
								'<div class="config-item"><label for="search-shortcut">Search</label><input type="text" id="search-shortcut" placeholder="e.g., k" value="k"></div>' +
								'<div class="config-item"><label for="askai-shortcut">Ask AI</label><input type="text" id="askai-shortcut" placeholder="e.g., j" value="j"></div>' +
								'<div class="config-item"><label for="config-shortcut">Config</label><input type="text" id="config-shortcut" placeholder="e.g., m" value="m"></div>' +
								'<div class="config-item"><label for="menu-shortcut">Menu</label><input type="text" id="menu-shortcut" placeholder="e.g., l" value="l"></div>' +
							'</div>' +
						'</div>' +
						'<div class="accordion-item">' +
							'<div class="accordion-header" data-accordion="api">' +
								'<span class="accordion-title">API</span>' +
								'<span class="accordion-icon">▼</span>' +
							'</div>' +
							'<div class="accordion-content" id="api-accordion">' +
								'<div class="accordion-item">' +
									'<div class="accordion-header" data-accordion="ai">' +
										'<span class="accordion-title">AI</span>' +
										'<span class="accordion-icon">▼</span>' +
									'</div>' +
									'<div class="accordion-content" id="ai-accordion">' +
										'<div class="config-item api-key-item"><label for="gemini-api-key">Google AI API Key</label><input type="text" id="gemini-api-key" placeholder="Enter your Gemini API key"></div>' +
									'</div>' +
								'</div>' +
								'<div class="accordion-item">' +
									'<div class="accordion-header" data-accordion="firebase">' +
										'<span class="accordion-title">Firebase</span>' +
										'<span class="accordion-icon">▼</span>' +
									'</div>' +
									'<div class="accordion-content" id="firebase-accordion">' +
										'<div class="config-item"><label for="firebase-config">Firebase Config Object</label><textarea id="firebase-config" placeholder="Paste your complete Firebase config here. You can paste the entire script block or just the JSON object." rows="8" style="width: 100%; font-family: monospace; font-size: 12px;"></textarea></div>' +
										'<div class="config-help-text">Paste the entire Firebase script block from Google Firebase console, or just the JSON object starting with { and ending with }</div>' +
										'<div class="config-item"><button id="debug-firebase" class="debug-button">Debug Firebase Config</button></div>' +
									'</div>' +
								'</div>' +
							'</div>' +
						'</div>' +
						'<div class="accordion-item">' +
							'<div class="accordion-header" data-accordion="workspace">' +
								'<span class="accordion-title">Workspace</span>' +
								'<span class="accordion-icon">▼</span>' +
							'</div>' +
							'<div class="accordion-content" id="workspace-accordion">' +
								'<div class="config-item"><label for="workspace-secret-key">Workspace Secret Key</label><input type="text" id="workspace-secret-key" placeholder="Enter your workspace secret key"></div>' +
							'</div>' +
						'</div>' +
						'<div class="accordion-item">' +
							'<div class="accordion-header" data-accordion="profiles">' +
								'<span class="accordion-title">Profiles</span>' +
								'<span class="accordion-icon">▼</span>' +
							'</div>' +
							'<div class="accordion-content" id="profiles-accordion">' +
								'<div class="accordion-item">' +
									'<div class="accordion-header" data-accordion="qr">' +
										'<span class="accordion-title">QR</span>' +
										'<span class="accordion-icon">▼</span>' +
									'</div>' +
									'<div class="accordion-content" id="qr-accordion">' +
										'<div class="config-item"><button id="show-qr-code" class="config-action-button">Code</button></div>' +
										'<div class="config-item"><button id="show-qr-scanner" class="config-action-button">Scan</button></div>' +
										'<div class="config-help-text">Generate a QR code containing your complete profile for easy sharing between devices.</div>' +
									'</div>' +
								'</div>' +
								'<div class="accordion-item">' +
									'<div class="accordion-header" data-accordion="data">' +
										'<span class="accordion-title">Data</span>' +
										'<span class="accordion-icon">▼</span>' +
									'</div>' +
									'<div class="accordion-content" id="data-accordion">' +
										'<div class="config-item"><button id="export-config" class="config-action-button">Export Profile</button></div>' +
										'<div class="config-item"><button id="import-config" class="config-action-button">Import Profile</button></div>' +
										'<div class="config-item"><input type="file" id="import-file" accept=".key" style="display: none;"></div>' +
										'<div class="config-help-text">Export saves all settings, API keys, and workspace credentials to a dockeryAI.key file for backup or sharing across devices.</div>' +
									'</div>' +
								'</div>' +
							'</div>' +
						'</div>' +
						'<div class="accordion-item">' +
							'<div class="accordion-header" data-accordion="purchase">' +
								'<span class="accordion-title">Purchase</span>' +
								'<span class="accordion-icon">▼</span>' +
							'</div>' +
							'<div class="accordion-content" id="purchase-accordion">' +
								'<div class="config-help-text">COMING SOON : Purchase premium profiles with pre-configured AI API keys, workspace credentials, and database access.  </div>' +
							'</div>' +
						'</div>' +
							'<div class="accordion-content" id="profiles-accordion">' +
								'<div class="config-item"><button id="export-config" class="config-action-button">Export Profile</button></div>' +
								'<div class="config-item"><button id="import-config" class="config-action-button">Import Profile</button></div>' +
								'<div class="config-item"><label for="import-file" style="display: none;">Import File</label><input type="file" id="import-file" accept=".key" style="display: none;"></div>' +
								'<div class="config-help-text">Export saves all settings, API keys, and workspace credentials to a dockeryAI.key file for backup or sharing across devices.</div>' +
							'</div>' +
						'</div>' +
					'</div>' +
					'<div class="back-bubble" id="back-to-main">Back</div>' +
					'<div class="qr-modal">' +
						'<div class="qr-modal-overlay"></div>' +
						'<div class="qr-modal-content">' +
							'<div id="qr-code-container" onclick="App.qr.closeModal()"></div>' +
						'</div>' +
					'</div>' +
					'<div class="qr-scanner-modal">' +
						'<div class="qr-scanner-overlay"></div>' +
						'<div class="qr-scanner-content">' +
							'<div id="qr-reader-container">' +
								'<video id="qr-video" width="100%" height="100%" playsinline></video>' +
								'<div class="qr-reader-grid"></div>' +
								'<canvas id="qr-canvas" style="display: none;"></canvas>' +
							'</div>' +
						'</div>' +
					'</div>';
			},
			datetime: function() {
						var e = new Array("Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"),
									t = new Array("January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"),
									a = new Date,
									i = a.getYear();
						1e3 > i && (i += 1900);
						var s = a.getDay(),
									n = a.getMonth(),
									r = a.getDate();
						10 > r && (r = "0" + r);
						var l = a.getHours(),
									c = a.getMinutes(),
									h = a.getSeconds(),
									o = "AM";
						l >= 12 && (o = "PM"), l > 12 && (l -= 12), 0 == l && (l = 12), 9 >= c && (c = "0" + c), 9 >= h && (h = "0" + h), $(".welcome .datetime .day").text(e[s]), $(".welcome .datetime .date").text(t[n] + " " + r + ", " + i), $(".welcome .datetime .time").text(l + ":" + c + ":" + h + " " + o)
			},
			title: function(e) {
						return $(".header>.title").text(e)
			},
			side: {
						nav: function() {
									this.toggle(), this.sidebarNav()
						},
						toggle: function() {
									$(".ion-ios-navicon, .header .title").on("touchstart click", function(e) {
												e.preventDefault();
												var wasActive = $(".sidebar").hasClass("active");
												$(".sidebar").toggleClass("active");
												$(".nav").removeClass("active");
												$(".sidebar .sidebar-overlay").removeClass("fadeOut animated").addClass("fadeIn animated");
												if ($(".sidebar").hasClass("active") && !wasActive) {
													$(".sidebar-menu .submenu").hide();
													currentMenuIndex = 0;
													updateMenuSelection();
													if (openedByKeyboard) {
														populateMenuItems();
													} else {
														currentMenuIndex = -1;
														updateMenuSelection();
													}
												} else if (! $(".sidebar").hasClass("active")) {
													currentMenuIndex = -1;
													updateMenuSelection();
													currentMenuIndex = -1;
													updateMenuSelection();
												}
												openedByKeyboard = false;
									}), $(".sidebar .sidebar-overlay").on("touchstart click", function(e) {
												e.preventDefault(), $(".ion-ios-navicon").click(), $(this).removeClass("fadeIn").addClass("fadeOut")
									}), $(".sidebar .sidebar-content").on("touchstart click", function(e) {
												if (!$(e.target).closest('.sidebar-menu').length) {
													e.preventDefault(), $(".ion-ios-navicon").click()
												}
									})
						},
						sidebarNav: function() {
									$(document).on("click", ".menu-category", function() {
										$(this).find(".submenu").slideToggle();
									});
									$(document).on("touchstart click", ".sidebar-menu a", function(e) {
												e.preventDefault();
												var href = $(this).attr("href");
												if (href.startsWith("#")) {
													var t = href.replace("#", "");
													if (t === "config") {
														$(".sidebar").toggleClass("active");
														App.config.openConfig();
													} else {
														$(".sidebar").toggleClass("active");
														$(".html").removeClass("visible");
														if (t === "home" || t === "" || t == null) {
															$(".html.welcome").addClass("visible");
														} else {
															$(".html." + t).addClass("visible");
														}
														App.title($(this).text());
													}
												} else {
													window.location.href = href;
												}
									});
						},
						keyboard: function() {
									App.side.shortcutKey = "k";
									App.side.askaiShortcut = "j";
									App.side.configShortcut = "m";
									App.side.menuShortcut = "l";
									$(document).on("keydown", function(e) {
										if (e.ctrlKey && e.key.toLowerCase() === App.side.shortcutKey.toLowerCase()) {
											e.preventDefault();
											$(".search-modal").toggleClass("active");
											if ($(".search-modal").hasClass("active")) {
												$(".search-modal input").focus();
												matches = [];
												currentSelection = -1;
												$(".search-suggestions").empty();
											}
										}
										if (e.ctrlKey && e.key.toLowerCase() === App.side.askaiShortcut.toLowerCase()) {
											e.preventDefault();
											$("#askai-content").text("");
											$(".askai-modal").toggleClass("active");
											if ($(".askai-modal").hasClass("active")) {
												App.askai.startSpeech();
											}
										}
										if (e.ctrlKey && e.key.toLowerCase() === App.side.configShortcut.toLowerCase()) {
											e.preventDefault();
											App.config.openConfig();
										}
										if (e.key === 'Escape') {
											if ($(".search-modal").hasClass("active")) {
												e.preventDefault();
												$(".search-modal").removeClass("active");
												matches = [];
												currentSelection = -1;
												$(".search-suggestions").empty();
											}
											if ($(".askai-modal").hasClass("active")) {
												e.preventDefault();
												$(".askai-modal").removeClass("active");
											}
										}
									if (e.ctrlKey && e.key.toLowerCase() === App.side.menuShortcut.toLowerCase()) {
										e.preventDefault();
										openedByKeyboard = true;
										$(".ion-ios-navicon").click();
									}
									if ($(".sidebar").hasClass("active")) {
										populateMenuItems();
										if (e.key === "ArrowDown") {
											e.preventDefault();
											currentMenuIndex = (currentMenuIndex + 1) % menuItems.length;
											updateMenuSelection();
										} else if (e.key === "ArrowUp") {
											e.preventDefault();
											currentMenuIndex = (currentMenuIndex - 1 + menuItems.length) % menuItems.length;
											updateMenuSelection();
										} else if (e.key === "ArrowRight") {
											e.preventDefault();
											if ($(menuItems[currentMenuIndex]).hasClass("menu-category")) {
												$(menuItems[currentMenuIndex]).find(".submenu").slideDown();
												populateMenuItems();
											}
										} else if (e.key === "ArrowLeft") {
											e.preventDefault();
											if ($(menuItems[currentMenuIndex]).closest(".submenu").length) {
												$(menuItems[currentMenuIndex]).closest(".submenu").slideUp();
												populateMenuItems();
											} else if ($(menuItems[currentMenuIndex]).hasClass("menu-category") && $(menuItems[currentMenuIndex]).find(".submenu").is(":visible")) {
												$(menuItems[currentMenuIndex]).find(".submenu").slideUp();
												populateMenuItems();
											}
										} else if (e.key === "Enter") {
											e.preventDefault();
											if (currentMenuIndex >= 0) {
												if ($(menuItems[currentMenuIndex]).hasClass("menu-category")) {
													$(menuItems[currentMenuIndex]).find(".submenu").slideToggle();
													populateMenuItems();
												} else {
													var link = $(menuItems[currentMenuIndex]).find("a").attr("href");
													if (link) {
														if (link.startsWith("#")) {
															const t = link.replace("#", "");
															$(".sidebar").toggleClass("active");
															$(".html").removeClass("visible");
															if (t === "config") {
																App.config.openConfig();

																$(".html." + t).addClass("visible");
																App.title($(menuItems[currentMenuIndex]).find("a").text());
															}
														} else {
															window.location.href = link;
														}
													}
												}
											}
										} else if (e.key === "Escape") {
											e.preventDefault();
											$(".ion-ios-navicon").click();
										}
									}
									});
									$(".header .ion-ios-search").on("click touchend", function(e) {
										e.stopPropagation();
										if (e.type === 'touchend') {
											e.preventDefault();
										}
										$(".search-modal").toggleClass("active");
										if ($(".search-modal").hasClass("active")) {
											setTimeout(() => {
												$(".search-modal input").focus();
											}, 100);
											matches = [];
											currentSelection = -1;
											$(".search-suggestions").empty();
										}
									});
						}
			},
			navigation: function() {
						let autoCloseTimer;
						$(".nav .mask").on("touchstart click", function(e) {
									e.preventDefault();
									const nav = $(this).parent();
									nav.toggleClass("active");
									if (nav.hasClass("active")) {
										// Opening, set timer to auto close after 5 seconds
										autoCloseTimer = setTimeout(() => {
											nav.removeClass("active");
											$(document).off("click.fabClose");
										}, 5000);
										// Add outside click to close
										$(document).on("click.fabClose", function(e) {
											if (!$(e.target).closest('.nav').length) {
												nav.removeClass("active");
												$(document).off("click.fabClose");
												clearTimeout(autoCloseTimer);
											}
										});
									} else {
										// Closing, clear timer and handler
										clearTimeout(autoCloseTimer);
										$(document).off("click.fabClose");
									}
						})
			},
			search: {
						bar: function() {
									$(".search-modal input").on("input", function(e) {
												var query = $(this).val().toLowerCase();
												if (query) {
													matches = [];
													const allApps = APP_REGISTRY.getAllApps();
													allApps.forEach(function(app) {
														const searchText = (app.name + " " + app.description).toLowerCase();
														if (searchText.includes(query.toLowerCase())) {
															matches.push({text: app.name, href: app.path});
														}
													});
													matches.sort(function(a,b) { return a.text.localeCompare(b.text); });
													currentSelection = matches.length > 0 ? 0 : -1;
													renderSuggestions();
												} else {
													$(".search-suggestions").empty();
													matches = [];
													currentSelection = -1;
												}
									});
									$(".search-modal input").on("keydown", function(e) {
												if (e.key === "ArrowDown") {
													e.preventDefault();
													currentSelection = Math.min(currentSelection + 1, matches.length - 1);
													renderSuggestions();
												} else if (e.key === "ArrowUp") {
													e.preventDefault();
													currentSelection = Math.max(currentSelection - 1, -1);
													renderSuggestions();
												} else if (e.key === "Enter") {
													e.preventDefault();
													let selected = currentSelection >= 0 ? matches[currentSelection] : matches[0];
													if (selected) {
														if (selected.href.startsWith("#")) {
															const t = selected.href.replace("#", "");
													if (t === "config") {
														App.config.openConfig();
													} else {
														$(".html").removeClass("visible");
														$(".html." + t).addClass("visible");
														App.title(selected.text);
													}
												} else {
															window.location.href = selected.href;
														}
													}
													$(".search-modal").removeClass("active");
													$(".search-modal input").val("");
													matches = [];
													currentSelection = -1;
													$(".search-suggestions").empty();
												}
									});
									$(".search-suggestions").on("touchend", ".suggestion", function(e) {
												e.stopPropagation();
												var index = $(this).data("index");
												var href = matches[index].href;
												if (href.startsWith("#")) {
													var t = href.replace("#", "");
													if (t === "config") {
														App.config.openConfig();
													} else {
														$(".html").removeClass("visible");
														$(".html." + t).addClass("visible");
														App.title(matches[index].text);
													}
												} else {
													window.location.href = href;
												}
												$(".search-modal").removeClass("active");
												$(".search-modal input").val("");
												matches = [];
												currentSelection = -1;
												$(".search-suggestions").empty();
									});
									$(".search-modal form").on("submit", function(e) {
												e.preventDefault();
									});
									$(".search-modal-overlay").on("click touchend", function(e) {
												// Only close if clicking the overlay itself, not its children
												if (e.target === this) {
													if (e.type === 'touchend') {
														e.preventDefault();
													}
													$(".search-modal").removeClass("active");
													matches = [];
													currentSelection = -1;
													$(".search-suggestions").empty();
												}
									});
									function renderSuggestions() {
												var html = "";
												matches.forEach(function(match, index) {
													var cls = index === currentSelection ? "selected" : "";
													html += "<div class='suggestion " + cls + "' data-index='" + index + "'>" + match.text + "</div>";
												});
												$(".search-suggestions").html(html);
									}
						},
						html: function(e) {
									$(".html").removeClass("visible"), $(".html.search").addClass("visible"), App.title("Result"), $(".html.search").html($(".html.search").html()), $(".html.search .key").html(e)
						}
			},
			config: {
						openConfig: function() {
							console.log('=== OPENING CONFIG PANEL ===');
							// SINGLE SOURCE OF TRUTH FOR OPENING CONFIG
							
							// Check if config is already open
							if ($(".html.config").length && $(".html.config").hasClass("visible")) {
								// Close config - remove everything
								$(".html.config").remove();
								$("#back-to-main").remove();
								$(".back-bubble").remove();
								$(".html").removeClass("visible");
								$(".html.welcome").addClass("visible");
								App.title("dockeryAI");
							} else {
								// Open config - clean up ALL existing elements first
								$(".html.config").remove();
								$("#back-to-main").remove();
								$(".back-bubble").remove();
								$(".qr-modal").remove(); // REMOVE ALL QR MODALS
								
								// Use requestAnimationFrame to avoid forced reflow
								requestAnimationFrame(() => {
									const configHtml = App.generateConfigHtml();
									console.log('Generated config HTML length:', configHtml.length);
									console.log('QR modal in HTML:', configHtml.includes('qr-modal'));
									
									$(".content").append('<div class="html config">' + configHtml + '</div>');
									
									// Batch DOM updates
									requestAnimationFrame(() => {
										$(".html").removeClass("visible");
										$(".html.config").addClass("visible");
										App.title("Config");
										App.config.populate();
										App.config.bind();
										
										// Verify QR modal exists after binding
										console.log('QR modal after bind:', $(".qr-modal").length);
									});
								});
							}
						},
						load: function() {
									var dark = localStorage.getItem("darkMode") === "true";
									var bg = localStorage.getItem("bgColor") || "#008080";
									var trans = parseFloat(localStorage.getItem("transparency")) || 1;
									var shortcut = localStorage.getItem("searchShortcut") || "k";
									var askaiShortcut = localStorage.getItem("askaiShortcut") || "j";
									var configShortcut = localStorage.getItem("configShortcut") || "m";
									var menuShortcut = localStorage.getItem("menuShortcut") || "l";
									var geminiApiKey = localStorage.getItem("geminiApiKey") || "";
									var firebaseConfig = localStorage.getItem("firebaseConfig") || "";
									var workspaceSecretKey = localStorage.getItem("secretKey") || "";
									this.apply(dark, bg, trans, shortcut, askaiShortcut, configShortcut, menuShortcut, geminiApiKey, firebaseConfig, workspaceSecretKey);
						},
						populate: function() {
									var dark = localStorage.getItem("darkMode") === "true";
									var bg = localStorage.getItem("bgColor") || "#008080";
									var trans = parseFloat(localStorage.getItem("transparency")) || 1;
									var shortcut = localStorage.getItem("searchShortcut") || "k";
									var askaiShortcut = localStorage.getItem("askaiShortcut") || "j";
									var configShortcut = localStorage.getItem("configShortcut") || "m";
									var menuShortcut = localStorage.getItem("menuShortcut") || "l";
									var geminiApiKey = localStorage.getItem("geminiApiKey") || "";
									var firebaseConfig = localStorage.getItem("firebaseConfig") || "";
									// Format Firebase config as pretty JSON if it exists
									if (firebaseConfig) {
										try {
											const parsed = JSON.parse(firebaseConfig);
											firebaseConfig = JSON.stringify(parsed, null, 2);
										} catch (e) {
											// Keep as-is if it's not valid JSON
										}
									}
									var workspaceSecretKey = localStorage.getItem("secretKey") || "";
									$("#dark-mode").prop("checked", dark);
									$("#bg-color").val(bg);
									$("#gemini-api-key").val(geminiApiKey);
									$("#firebase-config").val(firebaseConfig);
									$("#workspace-secret-key").val(workspaceSecretKey);
									$(".transparency-selector .option").removeClass("selected");
									$(".transparency-selector .option[data-value='" + trans + "']").addClass("selected");
									$("#search-shortcut").val(shortcut);
									$("#askai-shortcut").val(askaiShortcut);
									$("#config-shortcut").val(configShortcut);
									$("#menu-shortcut").val(menuShortcut);
						},
						save: function() {
									localStorage.setItem("darkMode", $("#dark-mode").is(":checked"));
									localStorage.setItem("bgColor", $("#bg-color").val());
									
									// Only save API keys if they have values
									const geminiApiKey = $("#gemini-api-key").val().trim();
									if (geminiApiKey) {
										localStorage.setItem("geminiApiKey", geminiApiKey);
									} else {
										localStorage.removeItem("geminiApiKey");
									}
									
									// Validate and save Firebase config only if it has a value
									const firebaseConfigText = $("#firebase-config").val().trim();
									if (firebaseConfigText) {
										try {
											// Test if the config can be parsed
											let configText = firebaseConfigText;
											if (configText.includes('<script')) {
												const match = configText.match(/const firebaseConfig\s*=\s*({[\s\S]*?});/);
												if (match) {
													configText = match[1];
												}
											}
											
											// Try parsing
											try {
												JSON.parse(configText);
											} catch {
												// Try JavaScript evaluation
												const configFunction = new Function('return ' + configText);
												configFunction();
											}
											
											// If we get here, parsing succeeded, store as clean JSON
											let cleanConfig = configText;
											// If it's already a JSON object, stringify it cleanly
											try {
												const parsed = JSON.parse(configText);
												cleanConfig = JSON.stringify(parsed);
											} catch (e) {
												// Keep as-is if parsing fails
											}
											localStorage.setItem("firebaseConfig", cleanConfig);
										} catch (error) {
											console.error('Invalid Firebase config format:', error);
											alert('Invalid Firebase config format. Please check your input.');
											return; // Don't save if config is invalid
										}
									} else {
										localStorage.removeItem("firebaseConfig");
									}
									
									// Only save workspace key if it has a value
									const workspaceSecretKey = $("#workspace-secret-key").val().trim();
									if (workspaceSecretKey) {
										localStorage.setItem("secretKey", workspaceSecretKey);
									} else {
										localStorage.removeItem("secretKey");
									}
									
									var trans = $(".transparency-selector .option.selected").data("value");
									localStorage.setItem("transparency", trans);
									localStorage.setItem("searchShortcut", $("#search-shortcut").val());
									localStorage.setItem("askaiShortcut", $("#askai-shortcut").val());
									localStorage.setItem("configShortcut", $("#config-shortcut").val());
									localStorage.setItem("menuShortcut", $("#menu-shortcut").val());
									this.apply($("#dark-mode").is(":checked"), $("#bg-color").val(), trans, $("#search-shortcut").val(), $("#askai-shortcut").val(), $("#config-shortcut").val(), $("#menu-shortcut").val(), $("#gemini-api-key").val(), $("#firebase-config").val(), $("#workspace-secret-key").val());
						},
						apply: function(dark, bg, trans, shortcut, askaiShortcut, configShortcut, menuShortcut, geminiApiKey, firebaseConfig, secretKey) {
									if (dark) {
										$("body").addClass("dark");
									}
									if (!dark) {
										$("body").removeClass("dark");
									}
									$("body").css("background", bg);
									$(".mobile-wrap").css("opacity", trans);
									App.side.shortcutKey = shortcut;
									App.side.askaiShortcut = askaiShortcut;
									App.side.configShortcut = configShortcut;
									App.side.menuShortcut = menuShortcut;
									

						},
						bind: function() {
									// Close all accordions initially when config opens
									$(".accordion-content").removeClass("active");
									$(".accordion-header").removeClass("active");
									
									// Accordion toggle functionality
									$(".accordion-header").off("click").on("click", function(e) {
												e.stopPropagation();
												var $header = $(this);
												var $content = $header.next(".accordion-content");
												var isActive = $header.hasClass("active");
												
												// Close all sibling accordions at the same level
												var $parentAccordion = $header.closest('.accordion-content, .html.config');
												$parentAccordion.find('.accordion-content').not($content).removeClass("active");
												$parentAccordion.find('.accordion-header').not($header).removeClass("active");
												
												// Toggle clicked accordion
												if (!isActive) {
													$header.addClass("active");
													$content.addClass("active");
												} else {
													$header.removeClass("active");
													$content.removeClass("active");
												}
									});
									
									$("#dark-mode").on("change", function() { App.config.save(); });
									$("#bg-color").on("input", function() { App.config.save(); });
									$("#bg-color").on("change", function() { App.config.save(); });
									$("#gemini-api-key").on("input", function() { App.config.save(); });
									$("#gemini-api-key").on("change", function() { App.config.save(); });
									$("#firebase-config").on("input", function() { App.config.save(); });
									$("#firebase-config").on("change", function() { App.config.save(); });
									$("#workspace-secret-key").on("input", function() { App.config.save(); });
									$("#workspace-secret-key").on("change", function() { App.config.save(); });
									$("#search-shortcut").on("change", function() { App.config.save(); });
									$("#askai-shortcut").on("change", function() { App.config.save(); });
									$("#config-shortcut").on("change", function() { App.config.save(); });
									$("#menu-shortcut").on("change", function() { App.config.save(); });
									$(".transparency-selector .option").on("click", function() {
												$(".transparency-selector .option").removeClass("selected");
												$(this).addClass("selected");
												App.config.save();
									});
									$("#debug-firebase").on("click", function() {
												const storedConfig = localStorage.getItem('firebaseConfig');
												console.log('Raw Firebase config from localStorage:', storedConfig);
												
												if (storedConfig) {
													let configText = storedConfig.trim();
													if (configText.includes('<script')) {
														const match = configText.match(/const firebaseConfig\s*=\s*({[\s\S]*?});/);
														if (match) {
															configText = match[1];
															console.log('Extracted config object:', configText);
														}
													}
													
													try {
														const parsed = JSON.parse(configText);
														console.log('JSON parsing successful:', parsed);
														alert('Firebase config is valid JSON format!');
													} catch (jsonError) {
														console.log('JSON parsing failed:', jsonError);
														try {
															const configFunction = new Function('return ' + configText);
															const parsed = configFunction();
															console.log('JavaScript parsing successful:', parsed);
															alert('Firebase config is valid JavaScript format!');
														} catch (jsError) {
															console.error('JavaScript parsing failed:', jsError);
															alert('Firebase config is invalid. Check console for details.');
														}
													}
												} else {
													console.log('No Firebase config found in localStorage');
													alert('No Firebase config saved yet.');
												}
									});
									// Export/Import buttons
									$("#export-config").on("click", function() {
												App.config.exportProfile();
									});
									$("#import-config").on("click", function() {
												$("#import-file").click();
									});
									$("#import-file").on("change", function(e) {
												App.config.importProfile(e.target.files[0]);
									});
									
									// Back button
									$("#back-to-main").off("click");
									$("#back-to-main").on("click", function() {
												$(".html.config").remove();
												$("#back-to-main").remove();
												$(".html").removeClass("visible");
												$(".html.welcome").addClass("visible");
												App.title("dockeryAI");
									});
									
									// QR Profile button
									$("#qr-profile").on("click", function() {
												App.qr.showQRModal();
									});
									
									// QR Code button
									$(document).off("click.qrcode").on("click.qrcode", "#show-qr-code", function() {
												console.log('QR CODE BUTTON CLICKED - GENERATING FROM INPUTS');
												
												// Show modal immediately
												$(".qr-modal").addClass("active");
												$("#qr-code-container").show();
												$("#qr-code-container").empty();
												
												// Defer QR generation to next frame to avoid blocking click
												requestAnimationFrame(() => {
													App.qr.generateQRCode();
													App.qr.setupCloseHandlers();
												});
											});
									
									// QR Scanner button
									$("#show-qr-scanner").on("click", function() {
												App.qr.showScannerModal();
									});
						},
						exportProfile: function() {
									// Collect all config data
									const profile = {
										version: "1.0",
										exported: new Date().toISOString(),
										ui: {
											darkMode: localStorage.getItem("darkMode") === "true",
											backgroundColor: localStorage.getItem("bgColor") || "#008080",
											transparency: parseFloat(localStorage.getItem("transparency")) || 1
										},
										keyboard: {
											searchShortcut: localStorage.getItem("searchShortcut") || "k",
											askaiShortcut: localStorage.getItem("askaiShortcut") || "j",
											configShortcut: localStorage.getItem("configShortcut") || "m",
											menuShortcut: localStorage.getItem("menuShortcut") || "l"
										},
										api: {
											geminiApiKey: localStorage.getItem("geminiApiKey") || "",
											firebaseConfig: localStorage.getItem("firebaseConfig") || ""
										},
										workspace: {
											secretKey: localStorage.getItem("secretKey") || ""
										}
									};
									
									// Create and download file
									const dataStr = JSON.stringify(profile, null, 2);
									const dataBlob = new Blob([dataStr], {type: 'application/json'});
									const url = URL.createObjectURL(dataBlob);
									const link = document.createElement('a');
									link.href = url;
									link.download = 'dockeryAI.key';
									link.style.display = 'none';
									document.body.appendChild(link);
									link.click();
									document.body.removeChild(link);
									URL.revokeObjectURL(url);
									
									// Show success message
									alert('Profile exported successfully as dockeryAI.key');
						},
						importProfile: function(file) {
									if (!file) return;
									
									const reader = new FileReader();
									reader.onload = function(e) {
										try {
											const profile = JSON.parse(e.target.result);
											
											// Validate profile structure
											if (!profile.version || !profile.ui || !profile.api || !profile.workspace) {
												throw new Error('Invalid profile file format');
											}
											
											// Import UI settings
											if (profile.ui.darkMode !== undefined) {
												localStorage.setItem("darkMode", profile.ui.darkMode.toString());
											}
											if (profile.ui.backgroundColor) {
												localStorage.setItem("bgColor", profile.ui.backgroundColor);
											}
											if (profile.ui.transparency !== undefined) {
												localStorage.setItem("transparency", profile.ui.transparency.toString());
											}
											
											// Import keyboard shortcuts
											if (profile.keyboard.searchShortcut) {
												localStorage.setItem("searchShortcut", profile.keyboard.searchShortcut);
											}
											if (profile.keyboard.askaiShortcut) {
												localStorage.setItem("askaiShortcut", profile.keyboard.askaiShortcut);
											}
											if (profile.keyboard.configShortcut) {
												localStorage.setItem("configShortcut", profile.keyboard.configShortcut);
											}
											if (profile.keyboard.menuShortcut) {
												localStorage.setItem("menuShortcut", profile.keyboard.menuShortcut);
											}
											
											// Import API settings
											if (profile.api.geminiApiKey) {
												localStorage.setItem("geminiApiKey", profile.api.geminiApiKey);
											}
											if (profile.api.firebaseConfig) {
												localStorage.setItem("firebaseConfig", profile.api.firebaseConfig);
											}
											
											// Import workspace settings
											if (profile.workspace.secretKey) {
												localStorage.setItem("secretKey", profile.workspace.secretKey);
											}
											
											// Reload config to show imported values
											App.config.load();
											App.config.populate();
											
											// Show success message
											alert('Profile imported successfully! Settings have been loaded.');
											
										} catch (error) {
											console.error('Import error:', error);
											alert('Error importing profile: ' + error.message);
										}
									};
									
									reader.readAsText(file);
						}
			},
			askai: {
						bind: function() {
									// Close modal on overlay click
									$(".askai-modal-overlay").on("click", function() {
										$(".askai-modal").removeClass("active");
									});
						},
						startSpeech: function() {
									if (!('webkitSpeechRecognition' in window)) {
										alert('Speech recognition not supported');
										return;
									}
									const recognition = new webkitSpeechRecognition();
									recognition.continuous = true;
									recognition.interimResults = true;
									recognition.lang = 'en-US';
									let currentTranscript = '';
									let lastSpeechTime = Date.now();
									let silenceTimer;
									recognition.onstart = function() {
										lastSpeechTime = Date.now();
										silenceTimer = setInterval(() => {
											if (Date.now() - lastSpeechTime > 2000) {
												recognition.stop();
											}
										}, 500);
									};
									recognition.onresult = function(event) {
										lastSpeechTime = Date.now();
										currentTranscript = '';
										for (let i = event.resultIndex; i < event.results.length; i++) {
											currentTranscript += event.results[i][0].transcript;
										}
		// Correct common misrecognitions for app names
		currentTranscript = currentTranscript.replace(/ios/gi, 'OS');
		currentTranscript = currentTranscript.replace(/oasis/gi, 'OS');
		currentTranscript = currentTranscript.replace(/last/gi, 'OS');
		currentTranscript = currentTranscript.replace(/list/gi, 'OS');
		currentTranscript = currentTranscript.replace(/ass/gi, 'OS');
		currentTranscript = currentTranscript.replace(/openspeakos/gi, 'open speakOS');
        currentTranscript = currentTranscript.replace(/speaks/gi, 'speakOS');
        currentTranscript = currentTranscript.replace(/sweet/gi, 'speak');
        currentTranscript = currentTranscript.replace(/speaker/gi, 'speak');
        currentTranscript = currentTranscript.replace(/broken/gi, 'open');
        currentTranscript = currentTranscript.replace(/open story/gi, 'open Starry');
        currentTranscript = currentTranscript.replace(/ghost story/gi, 'open Starry');
		currentTranscript = currentTranscript.replace(/speaker ass/gi, 'speakOS');
		currentTranscript = currentTranscript.replace(/speaker s/gi, 'speakOS');
		currentTranscript = currentTranscript.replace(/speak os/gi, 'speakOS');
		currentTranscript = currentTranscript.replace(/quick cam/gi, 'QuickCam');
		currentTranscript = currentTranscript.replace(/quick-cam/gi, 'QuickCam');
		currentTranscript = currentTranscript.replace(/starry/gi, 'Starry');
										// Show interim transcript
										$("#askai-content").text(currentTranscript);
									};
									recognition.onend = function() {
										clearInterval(silenceTimer);
										if (currentTranscript.trim()) {
											const query = currentTranscript.trim();
											$("#askai-content").text("Thinking...");
											App.askai.processCommand(query);
										}
									};
									recognition.onerror = function(event) {
										clearInterval(silenceTimer);
										console.error('Speech recognition error', event.error);
									};
									recognition.start();
						},

						processCommand: function(query) {
									const command = query.toLowerCase().trim();
									
									// Check for "open" command pattern
									if (command.startsWith("open ")) {
										const appName = command.replace("open ", "").trim();
										
										// Search for exact app name match
										const allApps = APP_REGISTRY.getAllApps();
										const matchedApp = allApps.find(app => 
											app.name.toLowerCase() === appName
										);
										
										if (matchedApp) {
											$("#askai-content").text(`Opening ${matchedApp.name}...`);
											setTimeout(() => {
												// Navigate to the app
												if (matchedApp.path.startsWith("#")) {
													const t = matchedApp.path.replace("#", "");
													$(".askai-modal").removeClass("active");
													$(".html").removeClass("visible");
													if (t === "config") {
														App.config.openConfig();
													} else {
														$(".html." + t).addClass("visible");
														App.title(matchedApp.name);
													}
												} else {
													window.location.href = matchedApp.path;
												}
											}, 500);
											return;
										}
									}
									
									// If no match found, show available apps
									$("#askai-content").text("App not found. Try: open Motion, open QuickCam, open SpeakOS, open POS, open Starry, etc.");
						}
			},
			hyperlinks: function() {
						$(".nav .nav-item").on("click", function(e) {
									e.preventDefault();
									var t = $(this).attr("href").replace("#", "");
									if (t === "speakos") {
										$(".nav").removeClass("active");
										window.location.href = "apps/speech/speakos/index.html";
									} else if (t === "motion") {
										$(".nav").removeClass("active");
										window.location.href = "apps/camera/motion/index.html";
									} else if (t === "askai") {
										$(".nav").removeClass("active");
										$("#askai-content").text("");
										$(".askai-modal").addClass("active");
										App.askai.startSpeech();
									} else if (t === "config") {
										$(".nav").removeClass("active");
										App.config.openConfig();
									} else {
										$(".html").removeClass("visible"), $(".html." + t).addClass("visible"), $(".nav").toggleClass("active"), App.title($(this).text())
									}
						})
			},
			qr: {
						closeModal: function() {
							console.log('CLOSE MODAL');
							$(".qr-modal").removeClass("active");
							$("#qr-code-container").hide();
						},
						showQRModal: function() {
									$(".qr-modal").addClass("active");
									App.qr.bindQRModal();
						},
						generateQRCode: function() {
									try {
										console.log('=== GENERATING QR CODE ===');
										console.log('QR container element:', $("#qr-code-container"));
										console.log('QR container children count:', $("#qr-code-container").children().length);
										
										// Get all data values and log them
										const geminiKey = localStorage.getItem("geminiApiKey") || "";
										const workspaceSecret = localStorage.getItem("secretKey") || "";
										const firebaseConfigStr = localStorage.getItem("firebaseConfig") || "";
										
										console.log('QR Data - Gemini Key:', geminiKey ? 'SET' : 'EMPTY');
										console.log('QR Data - Workspace Secret:', workspaceSecret ? 'SET' : 'EMPTY');
										console.log('QR Data - Firebase Config:', firebaseConfigStr ? 'SET' : 'EMPTY');
										
										// Get all config values
										const darkMode = localStorage.getItem("darkMode");
										const bgColor = localStorage.getItem("bgColor");
										const transparency = localStorage.getItem("transparency");
										const searchShortcut = localStorage.getItem("searchShortcut");
										const askaiShortcut = localStorage.getItem("askaiShortcut");
										const configShortcut = localStorage.getItem("configShortcut");
										const menuShortcut = localStorage.getItem("menuShortcut");
										
										// Create QR data
										const dataArray = [
											'a:' + geminiKey, // 'a' for API key
											'w:' + workspaceSecret, // 'w' for workspace
											'f:' + firebaseConfigStr, // 'f' for Firebase
											'd:' + (darkMode || '0'), // 'd' for dark mode
											'b:' + (bgColor || '#ffffff'), // 'b' for background color
											't:' + (transparency || '0.9'), // 't' for transparency
											's:' + (searchShortcut || 'k'), // 's' for search shortcut
											'k:' + (askaiShortcut || 'j'), // 'k' for AI shortcut
											'c:' + (configShortcut || 'm'), // 'c' for config shortcut
											'm:' + (menuShortcut || 'l') // 'm' for menu shortcut
										];
										console.log('QR DATA ARRAY:', dataArray);
										const ultraMinimalData = dataArray.join('|');
										console.log('QR FINAL STRING:', ultraMinimalData);
										
										// Check if data is still too long
										if (ultraMinimalData.length > 2953) {
											// Still too long - show error message
												console.log('ERROR: Even ultra-minimal data is too long for QR code');
												$('#qr-code-container').html(`
													<div style="padding: 20px; text-align: center;">
														<p style="color: #666; margin-bottom: 15px;">API keys too long for QR code.</p>
														<p style="color: #666; margin-bottom: 15px;">Please use Export/Import for this profile.</p>
														<p style="color: #666; font-size: 12px;">QR codes limited to ~3KB of data.</p>
														<p style="color: #666; font-size: 12px;">Your data is ${ultraMinimalData.length} characters.</p>
													</div>
												`);
												return;
											}
											
											const qrDiv = document.createElement('div');
											qrDiv.id = 'qrcode-minimal';
											document.getElementById('qr-code-container').appendChild(qrDiv);
											
											const qr = qrcode(0, 'H');
											qr.addData(ultraMinimalData);
											qr.make();
											

											
											const img = document.createElement('img');
											img.src = qr.createDataURL(10, 0);
											img.style.width = '256px';
											img.style.height = 'auto';
											qrDiv.appendChild(img);

									} catch (error) {
										console.error('Error generating QR code:', error);
										$('#qr-code-container').html('<div style="color: red; padding: 20px;">Error generating QR code. Please try again.</div>');
									}
						},
						setupCloseHandlers: function() {
									// Only QR code click closes modal - no overlay, no X button, no Escape key
						},
						bindQRModal: function() {
									// This function is now replaced by setupCloseHandlers
									App.qr.setupCloseHandlers();
									
									// Code button - handled by main event handler in config.bind()
									// No need for duplicate handler here
									
									// Scan button
									$("#show-qr-scanner").off("click").on("click", function() {
										$(".qr-modal").removeClass("active");
										$("#qr-code-container").hide();
										App.qr.showScannerModal();
									});
						},
						showScannerModal: function() {
									$(".qr-scanner-modal").addClass("active");
									App.qr.bindScannerModal();
						},
						bindScannerModal: function() {
									// Tap to close scanner
									$(".qr-scanner-overlay, #qr-reader-container").off("click").on("click", function() {
										App.qr.stopCamera(document.getElementById('qr-video'));
										$(".qr-scanner-modal").removeClass("active");
									});
									
									// Start camera
									App.qr.startCamera();
						},
						startCamera: function() {
									const video = document.getElementById('qr-video');
									const canvas = document.getElementById('qr-canvas');
									const context = canvas.getContext('2d', { willReadFrequently: true });
									
									navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
										.then(function(stream) {
											video.srcObject = stream;
											video.setAttribute('playsinline', true);
											video.play();
											
											function scan() {
												if (video.readyState === video.HAVE_ENOUGH_DATA) {
													canvas.height = video.videoHeight;
													canvas.width = video.videoWidth;
													context.drawImage(video, 0, 0, canvas.width, canvas.height);
													
													const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
													const code = jsQR(imageData.data, imageData.width, imageData.height, {
														inversionAttempts: 'dontInvert',
													});
													
													if (code && code.data) {
														// Try to parse and import the data
														const profile = App.qr.parseProfileData(code.data);
														if (profile) {
															App.qr.importFromQR(code.data);
															App.qr.stopCamera(video);
															$(".qr-scanner-modal").removeClass("active");
															// Play success sound
															const audio = new Audio('./index/ding.mp3');
															audio.volume = 1.0;
															audio.play().catch(e => console.log('Audio play failed:', e));
														}
														return;
													}
												}
												requestAnimationFrame(scan);
											}
											
											scan();
										})
										.catch(function(err) {
											document.getElementById('qr-reader-container').innerHTML = '<div style="color: white; text-align: center; padding-top: 100px;">Camera access denied</div>';
										});
						},
						stopCamera: function(video) {
									if (video.srcObject) {
										const tracks = video.srcObject.getTracks();
										tracks.forEach(track => track.stop());
										video.srcObject = null;
									}
						},
						parseProfileData: function(dataString) {
									try {
										console.log('Parsing QR data:', dataString);
										// Parse condensed key-value format
										const pairs = dataString.split('|');
										const profile = {};
										
										pairs.forEach(function(pair) {
											const [key, value] = pair.split(':');
											if (key && value !== undefined) {
												switch(key) {
													case 'a':
														profile.geminiApiKey = value; // 'a' for API key
														break;
													case 'w':
														profile.workspaceSecret = value; // 'w' for workspace
														break;
													case 'f':
														// Firebase config - take everything after first colon
														const firebaseIndex = pair.indexOf(':');
														if (firebaseIndex !== -1) {
															profile.firebaseConfig = pair.substring(firebaseIndex + 1);
														}
														break;
													case 'd':
														profile.darkMode = value; // 'd' for dark mode
														break;
													case 'b':
														profile.backgroundColor = value; // 'b' for background color
														break;
													case 't':
														profile.transparency = value; // 't' for transparency
														break;
													case 's':
														profile.searchShortcut = value; // 's' for search shortcut
														break;
													case 'k':
														profile.askaiShortcut = value; // 'k' for AI shortcut
														break;
													case 'c':
														profile.configShortcut = value; // 'c' for config shortcut
														break;
													case 'm':
														profile.menuShortcut = value; // 'm' for menu shortcut
														break;
												}
											}
										});
										
										console.log('Parsed profile:', profile);
										return profile;
									} catch (error) {
										console.error('Error parsing profile data:', error);
										return null;
									}
						},
						importFromQR: function(profileData) {
									console.log('Importing QR profile data...');
									const profile = App.qr.parseProfileData(profileData);
									if (!profile) {
										alert('Invalid QR code format');
										return;
									}
									
									console.log('Importing profile elements:', Object.keys(profile));
									
									// Import UI settings
									if (profile.darkMode !== undefined) {
										localStorage.setItem("darkMode", profile.darkMode);
									}
									if (profile.backgroundColor) {
										localStorage.setItem("bgColor", profile.backgroundColor);
									}
									if (profile.transparency !== undefined) {
										localStorage.setItem("transparency", profile.transparency);
									}
									
									// Import keyboard shortcuts
									if (profile.searchShortcut) {
										localStorage.setItem("searchShortcut", profile.searchShortcut);
									}
									if (profile.askaiShortcut) {
										localStorage.setItem("askaiShortcut", profile.askaiShortcut);
									}
									if (profile.configShortcut) {
										localStorage.setItem("configShortcut", profile.configShortcut);
									}
									if (profile.menuShortcut) {
										localStorage.setItem("menuShortcut", profile.menuShortcut);
									}
									
									// Import API keys
									if (profile.geminiApiKey !== undefined) {
										console.log('Setting geminiApiKey:', profile.geminiApiKey);
										localStorage.setItem("geminiApiKey", profile.geminiApiKey);
									}
									
									// Import Firebase config
									if (profile.firebaseConfig !== undefined && profile.firebaseConfig) {
										localStorage.setItem("firebaseConfig", profile.firebaseConfig);
									}
									
									// Import workspace secret
									if (profile.workspaceSecret !== undefined) {
										console.log('Setting secretKey:', profile.workspaceSecret);
										localStorage.setItem("secretKey", profile.workspaceSecret);
									}
									
									console.log('Profile import completed');
									App.config.load();
									App.config.populate();
								}
						}
 };
