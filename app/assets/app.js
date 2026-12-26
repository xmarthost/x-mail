/* X Mail client. Plain JavaScript, no framework and no build step. */
(() => {
'use strict';
const MARK = 'assets/mark.svg' + new URL(document.currentScript.src).search; // same version as this file, so an old logo is never cached
const $ = (s, r = document) => r.querySelector(s);
// Material Symbols, Apache License 2.0
const P = {
menu: 'M120-240v-60h720v60H120Zm0-210v-60h720v60H120Zm0-210v-60h720v60H120Z',
search: 'M796-121 533-384q-30 26-70 40.5T378-329q-108 0-183-75t-75-181q0-106 75-181t182-75q106 0 180.5 75T632-585q0 43-14 83t-42 75l264 262-44 44ZM377-389q81 0 138-57.5T572-585q0-81-57-138.5T377-781q-82 0-139.5 57.5T180-585q0 81 57.5 138.5T377-389Z',
tune: 'M427-120v-225h60v83h353v60H487v82h-60Zm-307-82v-60h247v60H120Zm187-166v-82H120v-60h187v-84h60v226h-60Zm120-82v-60h413v60H427Zm166-165v-225h60v82h187v60H653v83h-60Zm-473-83v-60h413v60H120Z',
inbox: 'M180-120q-24 0-42-18t-18-42v-600q0-24 18-42t42-18h600q24 0 42 18t18 42v600q0 24-18 42t-42 18H180Zm0-60h600v-136H634q-26 40-67.5 61.5T480-233q-45 0-86.5-21.5T326-316H180v136Zm374-136.5q33-23.5 56-59.5h170v-404H180v404h170q23 36 56.25 59.5 33.24 23.5 74 23.5Q521-293 554-316.5ZM180-180h600-600Z',
inboxF: 'M180-120q-24 0-42-18t-18-42v-600q0-24 18-42t42-18h600q24 0 42 18t18 42v600q0 24-18 42t-42 18H180Zm374-196.5q33-23.5 56-59.5h170v-404H180v404h170q23 36 56 59.5t74 23.5q41 0 74-23.5Z',
star: 'm323-245 157-94 157 95-42-178 138-120-182-16-71-168-71 167-182 16 138 120-42 178Zm-90 125 65-281L80-590l288-25 112-265 112 265 288 25-218 189 65 281-247-149-247 149Zm247-355Z',
starF: 'm233-120 65-281L80-590l288-25 112-265 112 265 288 25-218 189 65 281-247-149-247 149Z',
clock: 'm627-287 45-45-159-160v-201h-60v225l174 181ZM480-80q-82 0-155-31.5t-127.5-86Q143-252 111.5-325T80-480q0-82 31.5-155t86-127.5Q252-817 325-848.5T480-880q82 0 155 31.5t127.5 86Q817-708 848.5-635T880-480q0 82-31.5 155t-86 127.5Q708-143 635-111.5T480-80Zm0-400Zm0 340q140 0 240-100t100-240q0-140-100-240T480-820q-140 0-240 100T140-480q0 140 100 240t240 100Z',
send: 'M120-160v-640l760 320-760 320Zm60-93 544-227-544-230v168l242 62-242 60v167Zm0 0v-457 457Z',
file: 'M220-80q-24 0-42-18t-18-42v-680q0-24 18-42t42-18h361l219 219v521q0 24-18 42t-42 18H220Zm331-554v-186H220v680h520v-494H551ZM220-820v186-186 680-680Z',
archive: 'm480-270 156-156-40-40-86 86v-201h-60v201l-86-86-40 40 156 156ZM180-674v494h600v-494H180Zm0 554q-24.75 0-42.37-17.63Q120-155.25 120-180v-529q0-9.88 3-19.06 3-9.18 9-16.94l52-71q8-11 20.94-17.5Q217.88-840 232-840h495q14.12 0 27.06 6.5T775-816l53 71q6 7.76 9 16.94 3 9.18 3 19.06v529q0 24.75-17.62 42.37Q804.75-120 780-120H180Zm17-614h565l-36.41-46H233l-36 46Zm283 307Z',
trash: 'M261-120q-24.75 0-42.37-17.63Q201-155.25 201-180v-570h-41v-60h188v-30h264v30h188v60h-41v570q0 24-18 42t-42 18H261Zm438-630H261v570h438v-570ZM367-266h60v-399h-60v399Zm166 0h60v-399h-60v399ZM261-750v570-570Z',
spam: 'M480-281q14 0 24.5-10.5T515-316q0-14-10.5-24.5T480-351q-14 0-24.5 10.5T445-316q0 14 10.5 24.5T480-281Zm-30-144h60v-263h-60v263ZM330-120 120-330v-300l210-210h300l210 210v300L630-120H330Zm25-60h250l175-175v-250L605-780H355L180-605v250l175 175Zm125-300Z',
folder: 'M140-160q-24 0-42-18.5T80-220v-520q0-23 18-41.5t42-18.5h281l60 60h339q23 0 41.5 18.5T880-680v460q0 23-18.5 41.5T820-160H140Zm0-60h680v-460H456l-60-60H140v520Zm0 0v-520 520Z',
tag: 'M140-160q-24.75 0-42.37-17.63Q80-195.25 80-220v-520q0-24.75 17.63-42.38Q115.25-800 140-800h471q14.25 0 27 6.37 12.75 6.38 21 17.63l222 296-221 296q-8.25 11.25-21 17.62-12.75 6.38-27 6.38H140Zm0-60h471l195-260-195-260H140v520Zm236-260Z',
mail: 'M140-160q-24 0-42-18t-18-42v-520q0-24 18-42t42-18h434q-3 15-4 30t1 30H145l335 218 151-98q10 9 21 16.67 11 7.68 23 13.33L480-462 140-685v465h680v-360q16.79-4.78 31.4-13.39Q866-602 880-613v393q0 24-18 42t-42 18H140Zm0-580v520-520Zm542 57.88q-32-32.12-32-78T682.12-838q32.12-32 78-32T838-837.88q32 32.12 32 78T837.88-682q-32.12 32-78 32T682-682.12Z',
open: 'm480-920 371 222q17 9 23 24.5t6 30.5v463q0 24-18 42t-42 18H140q-24 0-42-18t-18-42v-463q0-15 6.5-30.5T109-698l371-222Zm0 466 336-197-336-202-336 202 336 197Zm0 67L140-587v407h680v-407L480-387Zm0 207h340-680 340Z',
all: 'M220-240q-24 0-42-18.5T160-300v-480q0-24 18-42t42-18h640q24 0 42 18t18 42v480q0 23-18 41.5T860-240H220Zm320-200L220-706v406h640v-406L540-440Zm0-79 315-261H225l315 261ZM100-120q-24 0-42-18.5T40-180v-559h60v559h720v60H100Zm760-586v-74H220v74-74h640v74Z',
reply: 'M780-200v-156q0-60-39-99t-99-39H236l163 163-43 43-236-236 236-236 43 43-163 163h406q85 0 141.5 56.5T840-356v156h-60Z',
rall: 'M316-288 80-524l236-236 43 43-193 193 193 193-43 43Zm503 88v-156q0-60-39-99t-99-39H376l163 163-43 43-236-236 236-236 43 43-163 163h305q85 0 141.5 56.5T879-356v156h-60Z',
fwd: '',
more: 'M479.86-160Q460-160 446-174.14t-14-34Q432-228 446.14-242t34-14Q500-256 514-241.86t14 34Q528-188 513.86-174t-34 14Zm0-272Q460-432 446-446.14t-14-34Q432-500 446.14-514t34-14Q500-528 514-513.86t14 34Q528-460 513.86-446t-34 14Zm0-272Q460-704 446-718.14t-14-34Q432-772 446.14-786t34-14Q500-800 514-785.86t14 34Q528-732 513.86-718t-34 14Z',
x: 'm249-207-42-42 231-231-231-231 42-42 231 231 231-231 42 42-231 231 231 231-42 42-231-231-231 231Z',
min: 'M200-450v-60h560v60H200Z',
max: 'M120-120v-300h60v198l558-558H540v-60h300v300h-60v-198L222-180h198v60H120Z',
left: 'M561-240 320-481l241-241 43 43-198 198 198 198-43 43Z',
right: 'M530-481 332-679l43-43 241 241-241 241-43-43 198-198Z',
down: 'M480-344 240-584l43-43 197 197 197-197 43 43-240 240Z',
back: 'm274-450 248 248-42 42-320-320 320-320 42 42-248 248h526v60H274Z',
minus: 'M200-450v-60h560v60H200Z',
plus: 'M450-450H200v-60h250v-250h60v250h250v60H510v250h-60v-250Z',
gear: 'm388-80-20-126q-19-7-40-19t-37-25l-118 54-93-164 108-79q-2-9-2.5-20.5T185-480q0-9 .5-20.5T188-521L80-600l93-164 118 54q16-13 37-25t40-18l20-127h184l20 126q19 7 40.5 18.5T669-710l118-54 93 164-108 77q2 10 2.5 21.5t.5 21.5q0 10-.5 21t-2.5 21l108 78-93 164-118-54q-16 13-36.5 25.5T592-206L572-80H388Zm48-60h88l14-112q33-8 62.5-25t53.5-41l106 46 40-72-94-69q4-17 6.5-33.5T715-480q0-17-2-33.5t-7-33.5l94-69-40-72-106 46q-23-26-52-43.5T538-708l-14-112h-88l-14 112q-34 7-63.5 24T306-642l-106-46-40 72 94 69q-4 17-6.5 33.5T245-480q0 17 2.5 33.5T254-413l-94 69 40 72 106-46q24 24 53.5 41t62.5 25l14 112Zm44-210q54 0 92-38t38-92q0-54-38-92t-92-38q-54 0-92 38t-38 92q0 54 38 92t92 38Zm0-130Z',
refresh: 'M480-160q-133 0-226.5-93.5T160-480q0-133 93.5-226.5T480-800q85 0 149 34.5T740-671v-129h60v254H546v-60h168q-38-60-97-97t-137-37q-109 0-184.5 75.5T220-480q0 109 75.5 184.5T480-220q83 0 152-47.5T728-393h62q-29 105-115 169t-195 64Z',
clip: 'M728-326q0 103-72.18 174.5-72.17 71.5-175 71.5Q378-80 305.5-151.5T233-326v-380q0-72.5 51.5-123.25T408-880q72 0 123.5 50.75T583-706v360q0 42-30 72t-72.5 30q-42.5 0-72.5-29.67-30-29.68-30-72.33v-370h60v370q0 17 12.5 29.5t30.64 12.5q18.14 0 30-12.5T523-346v-360q0-48-33.5-81t-81.71-33q-48.21 0-81.5 33.06T293-706v380q0 78 54.97 132T481-140q77.92 0 132.46-54Q668-248 668-326v-390h60v390Z',
image: 'M180-120q-24 0-42-18t-18-42v-600q0-24 18-42t42-18h600q24 0 42 18t18 42v600q0 24-18 42t-42 18H180Zm0-60h600v-600H180v600Zm56-97h489L578-473 446-302l-93-127-117 152Zm-56 97v-600 600Z',
link: 'M450-280H280q-83 0-141.5-58.5T80-480q0-83 58.5-141.5T280-680h170v60H280q-58.33 0-99.17 40.76-40.83 40.77-40.83 99Q140-422 180.83-381q40.84 41 99.17 41h170v60ZM325-450v-60h310v60H325Zm185 170v-60h170q58.33 0 99.17-40.76 40.83-40.77 40.83-99Q820-538 779.17-579q-40.84-41-99.17-41H510v-60h170q83 0 141.5 58.5T880-480q0 83-58.5 141.5T680-280H510Z',
ul: 'M377-198v-60h463v60H377Zm0-252v-60h463v60H377Zm0-253v-60h463v60H377ZM189-161q-28.05 0-48.02-19Q121-199 121-227.5t19.5-48q19.5-19.5 48-19.5t47.5 19.98q19 19.97 19 48.02 0 27.23-19.39 46.61Q216.23-161 189-161Zm0-252q-28.05 0-48.02-19.5Q121-452 121-480t19.98-47.5Q160.95-547 189-547q27.23 0 46.61 19.5Q255-508 255-480t-19.39 47.5Q216.23-413 189-413Zm-48.5-272.5Q121-705 121-733t19.5-47.5Q160-800 188-800t47.5 19.5Q255-761 255-733t-19.5 47.5Q216-666 188-666t-47.5-19.5Z',
ol: 'M120-80v-60h100v-30h-60v-60h60v-30H120v-60h120q17 0 28.5 11.5T280-280v40q0 17-11.5 28.5T240-200q17 0 28.5 11.5T280-160v40q0 17-11.5 28.5T240-80H120Zm0-280v-110q0-17 11.5-28.5T160-510h60v-30H120v-60h120q17 0 28.5 11.5T280-560v70q0 17-11.5 28.5T240-450h-60v30h100v60H120Zm60-280v-180h-60v-60h120v240h-60Zm189 431v-60h471v60H369Zm0-243v-60h471v60H369Zm0-243v-60h471v60H369Z',
quote: 'm248-240 94-162q-5 1-11 1.5t-11 .5q-66 0-113-47t-47-113q0-66 47-113t113-47q66 0 113 47t47 113q0 21-5.5 41T458-480L320-240h-72Zm360 0 94-162q-5 1-11 1.5t-11 .5q-66 0-113-47t-47-113q0-66 47-113t113-47q66 0 113 47t47 113q0 21-5.5 41T818-480L680-240h-72ZM376.5-503.5Q400-527 400-560t-23.5-56.5Q353-640 320-640t-56.5 23.5Q240-593 240-560t23.5 56.5Q287-480 320-480t56.5-23.5Zm360 0Q760-527 760-560t-23.5-56.5Q713-640 680-640t-56.5 23.5Q600-593 600-560t23.5 56.5Q647-480 680-480t56.5-23.5ZM680-560Zm-360 0Z',
clear: 'm507-524-77-76 24-56h-79L271-760h529v100H565l-58 136ZM806-56 457-406l-88 206H260l120-282L56-806l42-42L848-98l-42 42Z',
center: 'M120-120v-60h720v60H120Zm160-165v-60h400v60H280ZM120-450v-60h720v60H120Zm160-165v-60h400v60H280ZM120-780v-60h720v60H120Z',
check: 'M378-246 154-470l43-43 181 181 384-384 43 43-427 427Z',
dl: 'M480-313 287-506l43-43 120 120v-371h60v371l120-120 43 43-193 193ZM220-160q-24 0-42-18t-18-42v-143h60v143h520v-143h60v143q0 24-18 42t-42 18H220Z',
print: 'M658-648v-132H302v132h-60v-192h476v192h-60Zm-518 60h680-680Zm599 95q12 0 21-9t9-21q0-12-9-21t-21-9q-12 0-21 9t-9 21q0 12 9 21t21 9Zm-81 313v-192H302v192h356Zm60 60H242v-176H80v-246q0-45.05 30.5-75.53Q141-648 186-648h588q45.05 0 75.53 30.47Q880-587.05 880-542v246H718v176Zm102-236v-186.21Q820-562 806.78-575q-13.23-13-32.78-13H186q-19.55 0-32.77 13.22Q140-561.55 140-542v186h102v-76h476v76h102Z',
users: 'M38-160v-94q0-35 18-63.5t50-42.5q73-32 131.5-46T358-420q62 0 120 14t131 46q32 14 50.5 42.5T678-254v94H38Zm700 0v-94q0-63-32-103.5T622-423q69 8 130 23.5t99 35.5q33 19 52 47t19 63v94H738ZM250-523q-42-42-42-108t42-108q42-42 108-42t108 42q42 42 42 108t-42 108q-42 42-108 42t-108-42Zm426 0q-42 42-108 42-11 0-24.5-1.5T519-488q24-25 36.5-61.5T568-631q0-45-12.5-79.5T519-774q11-3 24.5-5t24.5-2q66 0 108 42t42 108q0 66-42 108ZM98-220h520v-34q0-16-9.5-31T585-306q-72-32-121-43t-106-11q-57 0-106.5 11T130-306q-14 6-23 21t-9 31v34Zm324.5-346.5Q448-592 448-631t-25.5-64.5Q397-721 358-721t-64.5 25.5Q268-670 268-631t25.5 64.5Q319-541 358-541t64.5-25.5ZM358-220Zm0-411Z',
edit: 'M180-180h44l472-471-44-44-472 471v44Zm-60 60v-128l575-574q8-8 19-12.5t23-4.5q11 0 22 4.5t20 12.5l44 44q9 9 13 20t4 22q0 11-4.5 22.5T823-694L248-120H120Zm659-617-41-41 41 41Zm-105 64-22-22 44 44-22-22Z',
code: 'M320-242 80-482l242-242 43 43-199 199 197 197-43 43Zm318 2-43-43 199-199-197-197 43-43 240 240-242 242Z',
home: 'M220-180h150v-250h220v250h150v-390L480-765 220-570v390Zm-60 60v-480l320-240 320 240v480H530v-250H430v250H160Zm320-353Z',
out: 'M180-120q-24 0-42-18t-18-42v-600q0-24 18-42t42-18h299v60H180v600h299v60H180Zm486-185-43-43 102-102H360v-60h363L621-612l43-43 176 176-174 174Z',
tpl: 'M510-570v-270h330v270H510ZM120-450v-390h330v390H120Zm390 330v-390h330v390H510Zm-390 0v-270h330v270H120Zm60-390h210v-270H180v270Zm390 330h210v-270H570v270Zm0-450h210v-150H570v150ZM180-180h210v-150H180v150Zm210-330Zm180-120Zm0 180ZM390-330Z',
undo: 'M259-200v-60h310q70 0 120.5-46.5T740-422q0-69-50.5-115.5T569-584H274l114 114-42 42-186-186 186-186 42 42-114 114h294q95 0 163.5 64T800-422q0 94-68.5 158T568-200H259Z',
redo: 'M392-200q-95 0-163.5-64T160-422q0-94 68.5-158T392-644h294L572-758l42-42 186 186-186 186-42-42 114-114H391q-70 0-120.5 46.5T220-422q0 69 50.5 115.5T391-260h310v60H392Z',
imp: 'm80-160 243.23-320L80-800h527q14.25 0 27 6.37 12.75 6.38 21 17.63l225 296-224 296q-8.25 11.25-21 17.62-12.75 6.38-27 6.38H80Zm120-60h407l198-260-198-260H200l198 260-198 260Zm303-260Z',
impF: 'm80-160 243.23-320L80-800h527q14.25 0 27 6.37 12.75 6.38 21 17.63l225 296-224 296q-8.25 11.25-21 17.62-12.75 6.38-27 6.38H80Z',
bag: 'M220-80q-24 0-42-18t-18-42v-520q0-24 18-42t42-18h110v-10q0-63 43.5-106.5T480-880q63 0 106.5 43.5T630-730v10h110q24 0 42 18t18 42v520q0 24-18 42t-42 18H220Zm0-60h520v-520H630v90q0 12.75-8.68 21.37-8.67 8.63-21.5 8.63-12.82 0-21.32-8.63-8.5-8.62-8.5-21.37v-90H390v90q0 12.75-8.68 21.37-8.67 8.63-21.5 8.63-12.82 0-21.32-8.63-8.5-8.62-8.5-21.37v-90H220v520Zm170-580h180v-10q0-38-26-64t-64-26q-38 0-64 26t-26 64v10ZM220-140v-520 520Z',
mute: 'M813-56 681-188q-28 20-60.5 34.5T553-131v-62q23-7 44.5-15.5T638-231L473-397v237L273-360H113v-240h156L49-820l43-43 764 763-43 44Zm-36-232-43-43q20-34 29.5-71.92Q773-440.85 773-481q0-103.32-60-184.66T553-769v-62q124 28 202 125.5T833-481q0 51-14 100t-42 93ZM643-422l-90-90v-130q47 22 73.5 66t26.5 96q0 15-2.5 29.5T643-422ZM473-592 369-696l104-104v208Zm-60 286v-150l-84-84H173v120h126l114 114Zm-42-192Z',
newwin: 'M180-120q-24 0-42-18t-18-42v-600q0-24 18-42t42-18h279v60H180v600h600v-279h60v279q0 24-18 42t-42 18H180Zm202-219-42-43 398-398H519v-60h321v321h-60v-218L382-339Z',
smile: 'M626-533q23 0 38.5-15.5T680-587q0-23-15.5-38.5T626-641q-23 0-38.5 15.5T572-587q0 23 15.5 38.5T626-533Zm-292 0q23 0 38.5-15.5T388-587q0-23-15.5-38.5T334-641q-23 0-38.5 15.5T280-587q0 23 15.5 38.5T334-533Zm267.5 236.5Q657-332 682-393H278q26 61 81 96.5T480-261q66 0 121.5-35.5ZM324-111.5Q251-143 197-197t-85.5-127Q80-397 80-480t31.5-156Q143-709 197-763t127-85.5Q397-880 480-880t156 31.5Q709-817 763-763t85.5 127Q880-563 880-480t-31.5 156Q817-251 763-197t-127 85.5Q563-80 480-80t-156-31.5ZM480-480Zm241 241q99-99 99-241t-99-241q-99-99-241-99t-241 99q-99 99-99 241t99 241q99 99 241 99t241-99Z',
note: 'M422.5-103.5Q399-127 399-161h162q0 34-23.5 57.5T480-80q-34 0-57.5-23.5ZM318-223v-60h324v60H318Zm5-121q-66-43-104.5-107.5T180-597q0-122 89-211t211-89q122 0 211 89t89 211q0 81-38 145.5T637-344H323Zm22-60h271q48-32 76-83t28-110q0-99-70.5-169.5T480-837q-99 0-169.5 70.5T240-597q0 59 28 110t77 83Zm135 0Z',
task: 'M480-80q-85 0-158-30.5T195-195q-54-54-84.5-127T80-480q0-84 30.5-157T195-764q54-54 127-85t158-31q75 0 140 24t117 66l-43 43q-44-35-98-54t-116-19q-145 0-242.5 97.5T140-480q0 145 97.5 242.5T480-140q145 0 242.5-97.5T820-480q0-30-4.5-58.5T802-594l46-46q16 37 24 77t8 83q0 85-31 158t-85 127q-54 54-127 84.5T480-80Zm-59-218L256-464l45-45 120 120 414-414 46 45-460 460Z',
addtask: 'M480-80q-85 0-158-30.5T195-195q-54-54-84.5-127T80-480q0-84 30.5-157T195-764q54-54 127-85t158-31q75 0 140 24t117 66l-43 43q-44-35-98-54t-116-19q-145 0-242.5 97.5T140-480q0 145 97.5 242.5T480-140q37 0 71.5-7t66.5-21l45 46q-41 20-87 31t-96 11Zm290-90v-120H650v-60h120v-120h60v120h120v60H830v120h-60ZM421-298 256-464l45-45 120 120 414-414 46 45-460 460Z',
filter: 'M400-240v-60h160v60H400ZM240-450v-60h480v60H240ZM120-660v-60h720v60H120Z',
caret: 'M480-360 280-559h400L480-360Z',
up: 'M480-554 283-357l-43-43 240-240 240 240-43 43-197-197Z',
subs: 'M480-463 140-680v460h386q0 14 2.5 30.5T535-160H140q-24 0-42-18.5T80-220v-520q0-23 18-41.5t42-18.5h680q23 0 41.5 18.5T880-740v291q-11-6-28.5-11.5T820-469v-211L480-463Zm0-64 340-213H140l340 213ZM640.5-94Q586-148 586-226.01q0-78.02 54.5-133Q695-414 773-414t132.5 54.99q54.5 54.98 54.5 133Q960-148 905.5-94 851-40 773-40T640.5-94ZM660-210h226v-40H660v40Zm-520-10v-520 520Z',
block: 'M324-111.5Q251-143 197-197t-85.5-127Q80-397 80-480t31.5-156Q143-709 197-763t127-85.5Q397-880 480-880t156 31.5Q709-817 763-763t85.5 127Q880-563 880-480t-31.5 156Q817-251 763-197t-127 85.5Q563-80 480-80t-156-31.5ZM480-140q61.01 0 117.51-20.5Q654-181 699-220L220-699q-38 46-59 102.17T140-480q0 142.37 98.81 241.19Q337.63-140 480-140Zm259-121q37-45 59-101.49 22-56.5 22-117.51 0-142.38-98.81-241.19T480-820q-60.66 0-116.83 21T261-739l478 478ZM480-480Z',
bell: 'M453-280h60v-240h-60v240Zm50.5-323.2q9.5-9.2 9.5-22.8 0-14.45-9.48-24.22-9.48-9.78-23.5-9.78t-23.52 9.78Q447-640.45 447-626q0 13.6 9.48 22.8 9.48 9.2 23.5 9.2t23.52-9.2ZM480.27-80q-82.74 0-155.5-31.5Q252-143 197.5-197.5t-86-127.34Q80-397.68 80-480.5t31.5-155.66Q143-709 197.5-763t127.34-85.5Q397.68-880 480.5-880t155.66 31.5Q709-817 763-763t85.5 127Q880-563 880-480.27q0 82.74-31.5 155.5Q817-252 763-197.68q-54 54.31-127 86Q563-80 480.27-80Zm.23-60Q622-140 721-239.5t99-241Q820-622 721.19-721T480-820q-141 0-240.5 98.81T140-480q0 141 99.5 240.5t241 99.5Zm-.5-340Z',
cal: 'M700-80v-120H580v-60h120v-120h60v120h120v60H760v120h-60Zm-520-80q-24 0-42-18t-18-42v-540q0-24 18-42t42-18h65v-60h65v60h260v-60h65v60h65q24 0 42 18t18 42v302q-15-2-30-2t-30 2v-112H180v350h320q0 15 3 30t8 30H180Zm0-470h520v-130H180v130Zm0 0v-130 130Z',
sleft: 'M120-120v-60h720v60H120Zm0-165v-60h480v60H120Zm0-165v-60h720v60H120Zm0-165v-60h480v60H120Zm0-165v-60h720v60H120Z',
sright: 'M120-780v-60h720v60H120Zm240 165v-60h480v60H360ZM120-450v-60h720v60H120Zm240 165v-60h480v60H360ZM120-120v-60h720v60H120Z',
ind: 'M120-120v-60h720v60H120Zm320-165v-60h400v60H440Zm0-165v-60h400v60H440Zm0-165v-60h400v60H440ZM120-780v-60h720v60H120Zm0 437v-276l141 136-141 140Z',
outd: 'M120-120v-60h720v60H120Zm320-165v-60h400v60H440Zm0-165v-60h400v60H440Zm0-165v-60h400v60H440ZM120-780v-60h720v60H120Zm141 437L120-483l141-136v276Z',
pen: 'm480-522 42 42 249-249-42-42-249 249ZM180-180h42l258-258-42-42-258 258v42Zm362-238L418-542l198-198-30-30-234 234-43-43 228-228q25-25 49.5-25.5T637-807l23 23 45-45q11-11 25-11t25 11l73 73q11 11 11 26t-11 26L542-418ZM244-120H120v-124l298-298 124 124-298 298Z',
chat: 'M880-81 721-240H300q-24.75 0-42.37-17.63Q240-275.25 240-300v-80h440q24.75 0 42.38-17.63Q740-415.25 740-440v-280h80q24.75 0 42.38 17.62Q880-684.75 880-660v579ZM140-425l75-75h405v-320H140v395ZM80-280v-540q0-24.75 17.63-42.38Q115.25-880 140-880h480q24.75 0 42.38 17.62Q680-844.75 680-820v320q0 24.75-17.62 42.37Q644.75-440 620-440H240L80-280Zm60-220v-320 320Z',
promo: 'M863-404 557-97q-9 8.5-20.25 12.75T514.25-80Q503-80 492-84.5T472-97L98-472q-8-8-13-18.96-5-10.95-5-23.04v-306q0-24.75 17.63-42.38Q115.25-880 140-880h307q12.07 0 23.39 4.87Q481.7-870.25 490-862l373 373q9.39 9 13.7 20.25 4.3 11.25 4.3 22.5t-4.5 22.75Q872-412 863-404ZM516-138l306-307-375-375H140v304l376 378ZM245-664q21 0 36.5-15.5T297-716q0-21-15.5-36.5T245-768q-21 0-36.5 15.5T193-716q0 21 15.5 36.5T245-664Zm236 185Z',
move: 'm526-410-75 75 42 42 147-147-147-147-42 42 75 75H320v60h206ZM140-160q-24 0-42-18.5T80-220v-520q0-23 18-41.5t42-18.5h281l60 60h339q23 0 41.5 18.5T880-680v460q0 23-18.5 41.5T820-160H140Zm0-60h680v-460H456l-60-60H140v520Zm0 0v-520 520Z',
sched: 'M120-160v-640l664 280h-59q-24 0-45.5 1t-37.5 4L180-710v168l242 62-242 60v167l282-118q-8 17-13.5 39.5T441-295L120-160Zm436 24.5Q500-191 500-269q0-79 56-135t134-56q78 0 134 56t56 135q0 78-56 133.5T690-80q-78 0-134-55.5ZM760-166l29-31-82-82v-120h-41v139l94 94ZM180-371v-339 457-118Z',
help: 'M511-258q11-11 11-27t-11-27q-11-11-27-11t-27 11q-11 11-11 27t11 27q11 11 27 11t27-11Zm-62-135h59q0-26 6.5-47.5T555-490q31-26 44-51t13-55q0-53-34.5-85T486-713q-49 0-86.5 24.5T345-621l53 20q11-28 33-43.5t52-15.5q34 0 55 18.5t21 47.5q0 22-13 41.5T508-512q-30 26-44.5 51.5T449-393Zm31 313q-82 0-155-31.5t-127.5-86Q143-252 111.5-325T80-480q0-83 31.5-156t86-127Q252-817 325-848.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 82-31.5 155T763-197.5q-54 54.5-127 86T480-80Zm0-60q142 0 241-99.5T820-480q0-142-99-241t-241-99q-141 0-240.5 99T140-480q0 141 99.5 240.5T480-140Zm0-340Z',
apps: 'M179-179q-19-19-19-47t19-47q19-19 47-19t47 19q19 19 19 47t-19 47q-19 19-47 19t-47-19Zm254 0q-19-19-19-47t19-47q19-19 47-19t47 19q19 19 19 47t-19 47q-19 19-47 19t-47-19Zm254 0q-19-19-19-47t19-47q19-19 47-19t47 19q19 19 19 47t-19 47q-19 19-47 19t-47-19ZM179-433q-19-19-19-47t19-47q19-19 47-19t47 19q19 19 19 47t-19 47q-19 19-47 19t-47-19Zm254 0q-19-19-19-47t19-47q19-19 47-19t47 19q19 19 19 47t-19 47q-19 19-47 19t-47-19Zm254 0q-19-19-19-47t19-47q19-19 47-19t47 19q19 19 19 47t-19 47q-19 19-47 19t-47-19ZM179-687q-19-19-19-47t19-47q19-19 47-19t47 19q19 19 19 47t-19 47q-19 19-47 19t-47-19Zm254 0q-19-19-19-47t19-47q19-19 47-19t47 19q19 19 19 47t-19 47q-19 19-47 19t-47-19Zm254 0q-19-19-19-47t19-47q19-19 47-19t47 19q19 19 19 47t-19 47q-19 19-47 19t-47-19Z',
Aa: 'm150-260 161-440h53l162 440h-52l-43-121H244l-43 121h-51Zm110-165h155l-77-217h-2l-76 217Zm406 175q-51 0-83.5-26T550-346q0-47 35.5-75.5T678-450q26 0 48.5 4.5T765-433v-18q0-38-20.5-58.5T685-530q-23 0-43 8t-37 25l-31-28q24-23 50-34t61-11q62 0 93.5 31t31.5 93v186h-44v-42h-4q-16 26-43.5 39T666-250Zm0-38q36 0 68-30t32-76q-16-8-38-13t-43-5q-42 0-65.5 17.5T596-346q0 26 20.5 42t49.5 16Z',
lock: 'M220-80q-24.75 0-42.37-17.63Q160-115.25 160-140v-434q0-24.75 17.63-42.38Q195.25-634 220-634h70v-96q0-78.85 55.61-134.42Q401.21-920 480.11-920q78.89 0 134.39 55.58Q670-808.85 670-730v96h70q24.75 0 42.38 17.62Q800-598.75 800-574v434q0 24.75-17.62 42.37Q764.75-80 740-80H220Zm0-60h520v-434H220v434Zm314.5-162.03Q557-324.06 557-355q0-30-22.67-54.5t-54.5-24.5q-31.83 0-54.33 24.5t-22.5 55q0 30.5 22.67 52.5t54.5 22q31.83 0 54.33-22.03ZM350-634h260v-96q0-54.17-37.88-92.08-37.88-37.92-92-37.92T388-822.08q-38 37.91-38 92.08v96ZM220-140v-434 434Z',
pip: 'M80-520v-60h178L57-780l43-43 200 200v-177h60v280H80Zm60 360q-24 0-42-18t-18-42v-230h60v230h340v60H140Zm680-280v-300H430v-60h390q24 0 42 18t18 42v300h-60ZM540-160v-220h340v220H540Z',
person: 'M372-523q-42-42-42-108t42-108q42-42 108-42t108 42q42 42 42 108t-42 108q-42 42-108 42t-108-42ZM160-160v-94q0-38 19-65t49-41q67-30 128.5-45T480-420q62 0 123 15.5T731-360q31 14 50 41t19 65v94H160Zm60-60h520v-34q0-16-9.5-30.5T707-306q-64-31-117-42.5T480-360q-57 0-111 11.5T252-306q-14 7-23 21.5t-9 30.5v34Zm324.5-346.5Q570-592 570-631t-25.5-64.5Q519-721 480-721t-64.5 25.5Q390-670 390-631t25.5 64.5Q441-541 480-541t64.5-25.5ZM480-631Zm0 411Z',
B: 'M275-200v-560h228q66 0 114.5 42T666-612q0 38-21 70t-56 49v6q43 14 69.5 50t26.5 81q0 68-52.5 112T510-200H275Zm86-76h144q38 0 66-25t28-63q0-37-28-62t-66-25H361v175Zm0-247h136q35 0 60.5-23t25.5-58q0-35-25.5-58.5T497-686H361v163Z',
I: 'M224-199v-80h134l139-409H338v-80h380v80H584L445-279h159v80H224Z',
U: 'M200-140v-60h560v60H200Zm123.5-198.5Q267-397 267-497v-343h83v343q0 63 34 101t96 38q62 0 96-38t34-101v-343h83v343q0 100-56.5 158.5T480-280q-100 0-156.5-58.5Z',
S: 'M504-160q-78 0-142-41.5T269-313l69-29q20 48 65 77t101 29q52 0 83-27t31-73q0-23-9.5-48.5T582-430h84q14 23 21 46t7 48q0 78-53 127t-137 49ZM80-490v-60h800v60H80Zm394-316q66 0 117 31t75 86l-69 31q-14-34-46.5-53T474-730q-49 0-79 24t-30 66q0 8 1 15t3 15h-74q-2-8-3-16t-1-16q0-73 51-118.5T474-806Z',
txt: 'M80 0v-160h800V0H80Zm140-280 220-560h80l220 560h-75l-57-150H352l-57 150h-75Zm156-214h208L482-765h-4L376-494Z',
hl: 'M80 0v-121h800V0H80Zm140-301h44l391-391-22-22-22-22-391 391v44Zm-60 60v-128l494-494q9-9 20-13t22-4q11 0 22.5 4t19.5 13l44 44q9 8 13.5 19.5T800-777q0 11-4.5 22T782-735L288-241H160Zm576-537-41-41 41 41Zm-81 86-22-22-22-22 44 44Z'
};
const NS = 'http://www.w3.org/2000/svg';
function ic(n, c = '') {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 -960 960 960'); s.setAttribute('class', `i i-${n} ${c}`); s.setAttribute('aria-hidden', 'true');
  for (const [k, z] of c.includes('fill') && P[n + 'F'] ? [[n, 'o'], [n + 'F', 'f']] : [[n, '']]) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', P[k] || P.reply); if (z) p.setAttribute('class', z); s.append(p); }
  return s;
}
/** DOM builder. Text is always inserted as text, never as HTML. */
function h(t, a, ...k) {
  const [tag, ...cl] = t.split('.'), e = document.createElement(tag || 'div');
  if (cl.length) e.className = cl.join(' ');
  if (tag === 'button') e.type = 'button';
  for (const n in a || {}) {
    const v = a[n];
    if (v == null || v === false) continue;
    if (n.startsWith('on')) e.addEventListener(n.slice(2), v);
    else if (n === 'style' || n === 'cls') n === 'cls' ? v.split(' ').forEach(c => c && e.classList.add(c)) : (e.style.cssText = v);
    else if (n in e && typeof v !== 'string') e[n] = v; else e.setAttribute(n, v === true ? '' : v);
  }
  e.append(...k.flat(9).filter(x => x != null && x !== false));
  return e;
}
const ib = (icon, title, fn, c = '') => h('button.ib', { title, 'aria-label': title, onclick: fn, cls: c }, icon in P ? ic(icon) : h('b', null, icon), h('span.bt', null, title.replace(/ \(.*/, '')));
const isPhone = () => matchMedia('(max-width:760px)').matches;

let S = {}, V = {}, rows = [], total = 0, sel = new Set(), cur = -1, T = null, wins = [], loading = false, seq = 0, listAt = 0;
let side, main, topq, app, lh, tho, rail;
const split = () => S.set.pane !== 'none' && !isPhone() && innerWidth > 1000, listOn = () => V.kind !== 'settings' && (!V.tf || split());
const mem = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('xm:' + S.user + ':' + k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem('xm:' + S.user + ':' + k, JSON.stringify(v)); } catch (e) {} } };
const CATS = { primary: ['inbox', 'Primary'], promotions: ['promo', 'Promotions'], social: ['users', 'Social'], updates: ['bell', 'Updates'], forums: ['chat', 'Forums'] };
let tabN = {}, tseq = 0, secs = null;

// ---------- server ----------
async function api(a, body, raw) {
  let r, j;
  try {
    r = await fetch('api.php?a=' + a, { method: 'POST', headers: { 'X-XMail': '1', 'Content-Type': raw ? 'application/octet-stream' : 'application/json' }, body: raw || JSON.stringify(body || {}), credentials: 'same-origin' });
  } catch (e) { throw new Error('You are offline. Check your connection.'); }
  if (r.redirected || !(r.headers.get('content-type') || '').includes('json')) { expired(); throw new Error('Your session has ended. Please sign in again.'); }
  j = await r.json();
  if (j.auth) expired();
  if (!r.ok) throw new Error(j.error || 'Something went wrong');
  return j;
}
let gone = false;
function expired() {
  if (gone || !app.isConnected) return; gone = true;
  dialog('Signed out', h('p', null, 'Your webmail session has ended. Sign in again to continue. Unsaved text stays on this page until you leave it.'), [['Sign in', () => { stopAsk = true; location.href = '../../'; }]]);
}
const fail = e => toast(e.message || String(e));

// ---------- formatting ----------
const LC = /^en/i.test(navigator.language) ? 'en-US' : undefined, fmt = (d, o) => new Intl.DateTimeFormat(LC, o).format(d);
function shortDate(t) {
  const d = new Date(t * 1e3), n = new Date();
  if (d.toDateString() === n.toDateString()) return fmt(d, { hour: 'numeric', minute: '2-digit' });
  return d.getFullYear() === n.getFullYear() ? fmt(d, { day: 'numeric', month: 'short' }) : fmt(d, { day: 'numeric', month: 'numeric', year: '2-digit' });
}
const longDate = t => fmt(new Date(t * 1e3), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const ago = t => { const m = Math.max(0, Math.floor((Date.now() / 1e3 - t) / 60)), f = (n, w) => `${n} ${w}${n === 1 ? '' : 's'} ago`; return m < 60 ? f(m, 'minute') : m < 1440 ? f(Math.floor(m / 60), 'hour') : f(Math.floor(m / 1440), 'day'); };
/** Like "10:28 AM (8 minutes ago)", "Mon, Dec 21, 4:05 PM (2 days ago)" or "Nov 5, 2026, 3:12 PM". */
function msgDate(t) { const d = new Date(t * 1e3), old = Date.now() / 1e3 - t, o = { hour: 'numeric', minute: '2-digit' }; if (d.toDateString() === new Date().toDateString()) return `${fmt(d, o)} (${ago(t)})`; return old < 1209600 && old > 0 ? `${fmt(d, { weekday: 'short', month: 'short', day: 'numeric', ...o })} (${ago(t)})` : fmt(d, { month: 'short', day: 'numeric', year: 'numeric', ...o }); }
const bytes = n => n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
const nm = a => a.n || a.a.split('@')[0];
const mine = a => a.a.toLowerCase() === S.user.toLowerCase();
const wantPics = new Set(); let picT;
/** Company logos (SVG) are shown only on messages whose sender was verified, so a forged address never gets the real logo. */
const okPic = (p, v) => p && (v || !p.startsWith('data:image/svg')) ? p : '';
function avatar(a, look, own, ver) {
  const s = (a && (a.n || a.a)) || '?', k = a ? a.a.toLowerCase() : ''; let x = 0; for (const c of k) x = (x * 31 + c.codePointAt(0)) % 360;
  const e = h('span.av', { style: `background:hsl(${x} 48% 38%)`, 'aria-hidden': 'true' }, [...s.replace(/^[^\p{L}\p{N}]+/u, '')][0] || '?');
  const pic = own || (a && mine(a) ? S.pic : okPic(S.pics[k], ver));
  if (pic) e.replaceChildren(h('img', { src: pic, alt: '' }));
  else if (look && k && S.set.pics && S.pics[k] === undefined && !mine(a)) {
    e.dataset.a = k; if (ver) e.dataset.v = 1; wantPics.add(k); clearTimeout(picT);
    picT = setTimeout(async () => { const l = [...wantPics].slice(0, 60); l.forEach(y => { wantPics.delete(y); S.pics[y] = ''; }); try { const r = (await api('pics', { a: l })).pics; Object.assign(S.pics, r); document.querySelectorAll('.av[data-a]').forEach(v => { if (okPic(S.pics[v.dataset.a], v.dataset.v)) v.replaceChildren(h('img', { src: S.pics[v.dataset.a], alt: '' })); }); } catch (y) {} }, 200);
  }
  return e;
}
function ink(hex) { const n = parseInt(hex.slice(1), 16); return (n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114 > 150 ? '#111' : '#fff'; }
function labelChips(ids) { return S.set.labels.filter(l => ids.includes(l.id)).map(l => h('span.lb', { style: `background:${l.color};color:${ink(l.color)}` }, l.name)); }
const folder = (id = '') => id.startsWith('role:') ? byRole(id.slice(5)) || { id, name: id, role: id.slice(5), none: 1 } : S.folders.find(f => f.id === id) || { id, name: id, role: '' };
const word = () => S.brand.replace(/^X (?=Mail$)/, ''); // the logo itself is the X
const byRole = r => S.folders.find(f => f.role === r);
const ROLE = { inbox: 'Inbox', drafts: 'Drafts', sent: 'Sent', trash: 'Trash', junk: 'Spam', archive: 'Archive', snoozed: 'Snoozed', scheduled: 'Scheduled' };
const RICON = { inbox: 'inbox', drafts: 'file', sent: 'send', trash: 'trash', junk: 'spam', archive: 'archive', snoozed: 'clock', scheduled: 'sched' };
const fname = f => ROLE[f.role] || f.name;

// ---------- toast, popover, dialog ----------
let tEl, tTimer;
function toast(msg, btn, fn, ms = 6000) {
  tEl && tEl.remove(); clearTimeout(tTimer);
  const me = tEl = h('div.toast', { role: 'status' }, h('span', null, msg), btn && h('button', { onclick: () => { me.remove(); fn(); } }, btn), h('button', { 'aria-label': 'Dismiss', onclick: () => me.remove() }, '✕'));
  document.body.append(me); tTimer = setTimeout(() => me.remove(), ms); return me;
}
let popEl;
function closePop() { if (popEl) { popEl.remove(); popEl = null; } }
function pop(anchor, content, cls) {
  closePop(); const p = popEl = h('div.pop', { cls }, content); document.body.append(p);
  const r = anchor.getBoundingClientRect ? anchor.getBoundingClientRect() : anchor, w = p.offsetWidth, H = p.offsetHeight;
  p.style.left = Math.max(6, Math.min(r.left, innerWidth - w - 6)) + 'px';
  p.style.top = Math.max(6, r.bottom + H + 6 > innerHeight ? Math.max(6, r.top - H - 4) : r.bottom + 4) + 'px';
  const f = p.querySelector('input,button'); if (f && !isPhone()) f.focus({ preventScroll: true });
  return p;
}
const it = (icon, text, fn, extra) => h('button.it', { onclick: () => { closePop(); fn(); } }, icon && ic(icon), h('span', null, text), extra && h('small', null, extra));
document.addEventListener('mousedown', e => { if (popEl && !popEl.contains(e.target)) closePop(); }, true);
function dialog(title, body, btns = [], big) {
  const prev = document.activeElement;
  const close = () => { o.remove(); prev && prev.focus && prev.focus(); };
  const d = h('div.dlg', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title, cls: big ? 'big' : '' }, h('header', null, h('span', null, title), ib('x', 'Close', close)), body.classList && body.classList.contains('raw') ? body : h('div.bd', null, body),
    btns.length && h('footer', null, btns.map(([t, fn, c], i) => h('button.btn', { cls: c || '', onclick: async e => { e.target.disabled = true; try { if (await fn() !== false) close(); } catch (x) { fail(x); } e.target.disabled = false; } }, t))));
  const o = h('div.ov', { onmousedown: e => { if (e.target === o) close(); } }, d); o.close = close;
  o.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { popEl ? closePop() : close(); } else if (e.key === 'Enter' && e.target.tagName === 'INPUT' && btns.length && !big) { e.preventDefault(); d.querySelector('footer .btn:last-child').click(); } });
  document.body.append(o); const f = d.querySelector('.bd input,footer .btn:last-child'); f && f.focus(); return o;
}
const confirmDlg = (title, text, ok, fn) => dialog(title, h('p', null, text), [['Cancel', () => {}, 'txt'], [ok, fn, 'red']]);
function ask(title, label, val, ok, fn) { const i = h('input', { value: val || '', maxlength: '80' }); dialog(title, h('label.f', null, h('span', null, label), i), [['Cancel', () => {}, 'txt'], [ok, () => fn(i.value.trim())]]); i.select(); }

// ---------- routing: #kind/arg/page/threadFolder/uids ----------
function go(kind, arg = '', page = 0, tf, tu) { const x = '#' + [kind, arg, page, ...(tf ? [tf, tu.join('.')] : [])].map(encodeURIComponent).join('/'); if (location.hash === x) route(); else location.hash = x; }
function route() {
  const p = location.hash.slice(1).split('/').map(x => { try { return decodeURIComponent(x); } catch (e) { return ''; } });
  const v = { kind: p[0] || 'f', arg: p[1] || (p[0] && p[0] !== 'f' ? '' : 'INBOX'), page: +p[2] || 0, tf: p[3] || '', tu: (p[4] || '').split('.').map(Number).filter(Boolean) };
  const same = V.kind === v.kind && V.arg === v.arg && V.page === v.page; const wasT = !!V.tf;
  if (!same) { sel.clear(); cur = -1; rows = []; if (V.kind !== v.kind || V.arg !== v.arg) unreadOnly = false; }
  V = v; closePop(); side.classList.remove('open');
  if (topq && document.activeElement !== topq) topq.value = v.kind === 'q' ? v.arg : '';
  drawSide(); app.classList.toggle('inthread', !!v.tf || v.kind === 'settings');
  const id = v.tf ? v.tf + ':' + v.tu.join('.') : ''; wins.filter(w => w.inline && w.inline !== id).forEach(w => w.leave());
  layout();
  if (v.kind === 'settings') { T = null; tseq++; seq++; drawSettings(); return; }
  if (v.tf) { openThread(id); if (split()) same && rows.length ? drawList() : load(); return; }
  T = null; tseq++; if (split()) tho.replaceChildren(h('div.empty', null, ic('mail'), 'Select a conversation to read it here'));
  if (same && wasT && rows.length) { drawList(); if (Date.now() - listAt > 30000) load(true); } else load();
}
const backToList = () => go(V.kind, V.arg, V.page);
function layout() { const st = V.kind === 'settings', sp = split() && !st; main.className = 'main' + (sp ? ' split ' + S.set.pane : ''); lh.hidden = !listOn() && !st; tho.hidden = !V.tf && !sp; }

// ---------- frame ----------
function theme() {
  const t = S.set.theme, d = t === 'dark' || (t === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches);
  document.documentElement.dataset.theme = d ? 'dark' : 'light'; document.documentElement.dataset.density = S.set.density; document.documentElement.dataset.wall = S.set.wall; document.documentElement.classList.toggle('btxt', S.set.btnText);
}
function frame() {
  topq = h('input', { type: 'search', placeholder: 'Search mail', 'aria-label': 'Search mail', enterkeyhint: 'search', autocomplete: 'off', onkeydown: e => { if (e.key === 'Enter') { topq.blur(); const q = topq.value.trim(); q ? go('q', q) : go('f', 'INBOX'); } } });
  const sbox = h('div.search', { role: 'search' }, ib('search', 'Search', () => { const q = topq.value.trim(); q ? go('q', q) : topq.focus(); }, 'go'), topq, ib('tune', 'Search options', () => advanced(sbox)));
  side = h('nav.side', { 'aria-label': 'Folders' }); lh = h('div.host.lh'); tho = h('div.host.tho'); main = h('main.main', null, lh, tho); rail = h('aside.rail', { 'aria-label': 'Side panel' }); suggest(sbox);
  app.replaceChildren(
    h('header.top', null, ib('menu', 'Menu', () => isPhone() ? side.classList.toggle('open') : side.classList.toggle('mini'), 'menu'),
      h('a.brand', { href: '#f/INBOX/0', title: S.brand, 'aria-label': S.brand }, h('img', { src: MARK, alt: '' }), h('span', null, word())), sbox, h('div.sp'),
      ib('help', 'Keyboard shortcuts', () => settings('Shortcuts'), 'dk'), ib('gear', 'Settings', () => openRail('qs'), 'dk'), ib('apps', 'Apps', e => apps(e.currentTarget), 'dk'), h('button', { title: S.user, 'aria-label': 'Account', cls: 'me', onclick: e => account(e.currentTarget) }, avatar({ n: S.set.name, a: S.user }))),
    h('div.mid', null, side, main, rail, h('div.scrim', { onclick: () => side.classList.remove('open') })),
    h('button.fab', { onclick: () => compose(), 'aria-label': 'Compose' }, ic('edit'), h('span', null, 'Compose')), h('div.wins'));
  drawRail();
}
const webtools = () => { location.href = '../../webmail/jupiter/index.html?mailclient=none'; };
function apps(a) { const t = (i, l, f, c) => h('button.app', { onclick: () => { closePop(); f(); } }, h('i', { style: 'color:' + c }, ic(i)), l); pop(a, h('div.apps', null, t('inbox', 'Mail', () => go('f', 'INBOX'), '#00806a'), t('person', 'Contacts', () => settings('Contacts'), '#1a73e8'), t('task', 'Tasks', () => openRail('tasks', 1), '#1a73e8'), t('note', 'Notes', () => openRail('notes', 1), '#e8a106'), t('gear', 'Settings', () => settings(), '#5f6368'), t('home', 'cPanel tools', webtools, '#d9480f')), 'wide'); }
function account(a) {
  pop(a, [h('div.pad.who2', null, avatar({ n: S.set.name, a: S.user }), h('b', null, S.set.name || S.user), S.set.name && h('div', { style: 'color:var(--dim)' }, S.user)), h('hr'),
    it('gear', 'Settings', () => settings()), it('users', 'Contacts', () => settings('Contacts')), it('task', 'Tasks', () => padDlg('tasks')), it('note', 'Notes', () => padDlg('notes')),
    it('home', 'cPanel webmail tools', () => { location.href = '../../webmail/jupiter/index.html?mailclient=none'; }), it('out', 'Sign out', () => { location.href = '../../logout/'; })]);
}
function drawSide() {
  const n = (icon, text, kind, arg, cnt, opt = {}) => {
    const e = h('button.nav', { cls: ((V.kind === kind && (V.arg === arg || (kind === 'f' && folder(V.arg).id === arg))) || (V.kind === 'cat' && arg === 'INBOX') ? 'on ' : '') + (cnt && opt.bold ? 'un' : ''), title: text, onclick: () => opt.fn ? opt.fn() : go(kind, arg) }, opt.dot ? h('i.ld', { style: 'color:' + opt.dot }, ic('tag')) : ic(icon, 'fill'), h('span.t', null, text),
      opt.menu && h('span.ib.sm.m', { role: 'button', tabindex: '0', 'aria-label': 'Options for ' + text, onclick: x => { x.stopPropagation(); opt.menu(x.currentTarget); } }, ic('more')), cnt ? h('span.c', { cls: opt.menu ? 'h' : '' }, cnt > 9999 ? '9999+' : String(cnt)) : null);
    if (opt.drop) {
      e.addEventListener('dragover', x => { if (x.dataTransfer.types.includes('text/xmail')) { x.preventDefault(); e.classList.add('drop'); } });
      e.addEventListener('dragleave', () => e.classList.remove('drop'));
      e.addEventListener('drop', x => { x.preventDefault(); e.classList.remove('drop'); opt.drop(); });
    }
    return e;
  };
  const f = r => { const x = byRole(r) || { id: 'role:' + r, total: 0, unread: 0 }; return n(RICON[r], ROLE[r], 'f', x.id, ['drafts', 'scheduled', 'snoozed'].includes(r) ? x.total : ['inbox', 'junk'].includes(r) ? x.unread : 0,
    { bold: r === 'inbox', drop: ['inbox', 'archive', 'trash', 'junk'].includes(r) && (() => act(r === 'junk' ? 'spam' : r, picked())) }); };
  const own = S.folders.filter(x => !x.role && x.sel).sort((a, b) => a.name.localeCompare(b.name));
  const t = side.scrollTop, more = mem.get('more', false);
  side.replaceChildren(h('div.brand.mbrand', { style: 'display:none;padding:4px 0 14px 12px;width:auto', 'aria-label': S.brand }, h('img', { src: MARK, alt: '' }), word()),
    h('button.compose', { onclick: () => compose() }, ic('edit'), h('span.t', null, 'Compose')),
    ...[f('inbox'), n('star', 'Starred', 'starred', ''), f('snoozed'), f('sent'), f('drafts'), n('bag', 'Purchases', 'purchases', ''), n(more ? 'up' : 'down', more ? 'Less' : 'More', '-', '-', 0, { fn: () => { mem.set('more', !more); drawSide(); } }),
      ...(more ? [n('imp', 'Important', 'important', ''), f('scheduled'), n('all', 'All Mail', 'all', ''), f('junk'), f('trash'), n('subs', 'Manage subscriptions', '-', '-', 0, { fn: subsDlg }), n('gear', 'Manage labels', '-', '-', 0, { fn: () => settings('Labels') }), n('plus', 'Create new label', '-', '-', 0, { fn: () => editLabel() })] : [])].filter(Boolean),
    h('h4', null, 'Labels', ib('plus', 'Create new label', () => editLabel(), 'sm')),
    ...S.set.labels.filter(l => !l.hide).map(l => n('tag', l.name, 'label', l.id, 0, { dot: l.color, drop: () => act('label', picked(), { add: [l.id] }), menu: a => pop(a, [it('edit', 'Edit', () => editLabel(l)), it('trash', 'Remove label', () => confirmDlg('Remove label?', `"${l.name}" will be removed. Your messages stay where they are.`, 'Remove', async () => { await save({ labels: S.set.labels.filter(x => x.id !== l.id) }); drawSide(); }))]) })),
    ...own.map(x => n('folder', x.name, 'f', x.id, x.unread, { bold: true, drop: () => act('move', picked(), { to: x.id }), menu: a => pop(a, [it('edit', 'Rename', () => ask('Rename folder', 'Name', x.name.split('/').pop(), 'Rename', async v => { S.folders = (await api('folder', { op: 'rename', f: x.id, name: v })).folders; drawSide(); })),
      it('trash', 'Delete folder', () => confirmDlg('Delete folder?', `"${x.name}" will be deleted and its messages moved to Trash.`, 'Delete', async () => { S.folders = (await api('folder', { op: 'delete', f: x.id })).folders; go('f', 'INBOX'); }))]) })));

  side.scrollTop = t;
  const u = (byRole('inbox') || {}).unread; document.title = (u ? `(${u}) ` : '') + title() + ' - ' + S.brand;
}
const newFolder = cb => ask('New folder', 'Name (use / for a subfolder)', '', 'Create', async v => { const old = new Set(S.folders.map(f => f.id)); S.folders = (await api('folder', { op: 'create', name: v })).folders; drawSide(); const f = S.folders.find(x => !old.has(x.id)); cb && f && cb(f.id); });
function editLabel(l, cb) {
  const n = h('input', { value: l ? l.name : '', maxlength: '40' }), c = h('input', { type: 'color', value: l ? l.color : ['#2563eb', '#16a34a', '#d97706', '#dc2626', '#7c3aed', '#0891b2', '#db2777'][S.set.labels.length % 7] });
  dialog(l ? 'Edit label' : 'New label', [h('label.f', null, h('span', null, 'Name'), n), h('label.f', null, h('span', null, 'Colour'), c)], [['Cancel', () => {}, 'txt'], ['Save', async () => {
    if (!n.value.trim()) return false;
    const x = { id: l ? l.id : '', name: n.value, color: c.value, hide: l ? l.hide : false }; await save({ labels: l ? S.set.labels.map(y => y.id === l.id ? x : y) : [...S.set.labels, x] }); drawSide(); redraw(); cb && cb(S.set.labels.at(-1));
  }]]);
}
const save = async s => { S.set = (await api('settings', s)).set; theme(); };
function title() { if (V.kind === 'f') return fname(folder(V.arg)); if (V.kind === 'label') return (S.set.labels.find(l => l.id === V.arg) || { name: 'Label' }).name; return { settings: 'Settings', starred: 'Starred', important: 'Important', purchases: 'Purchases', all: 'All Mail', q: 'Search results', cat: (CATS[V.arg] || [])[1] }[V.kind] || ''; }
const redraw = () => { layout(); if (V.kind === 'settings') return; if (listOn()) drawList(); if (T) drawThread(); };

// ---------- message list ----------
let unreadOnly = false;
async function load(quiet) {
  const my = ++seq; if (V.kind === 'f' && folder(V.arg).none) { loading = false; rows = []; total = 0; if (listOn()) drawList(); return; } loading = !quiet; if (!quiet) { rows = []; drawList(); }
  const q = { page: V.page, unread: unreadOnly }; if (V.kind === 'q') q.q = V.arg; else if (V.kind === 'cat') { q.f = 'INBOX'; q.cat = V.arg; } else if (V.kind === 'f') { q.f = folder(V.arg).id; if (V.arg === 'INBOX') q.cat = 'primary'; } else q[V.kind] = V.arg || 1;
  try {
    const r = await api('list', q); if (my !== seq) return;
    const keep = new Set(rows.filter(r => sel.has(r)).map(key)); rows = r.rows; total = r.total; secs = r.secs || null; if (r.tabs) tabN = r.tabs; sel = new Set(rows.filter(x => keep.has(key(x)))); listAt = Date.now(); loading = false;
    if (listOn()) { if (!rows.length && V.page && total) return go(V.kind, V.arg, 0); drawList(); }
  } catch (e) { if (my !== seq) return; loading = false; fail(e); if (listOn()) drawList(e.message); }
}
const key = r => r.f + ':' + r.u.at(-1);
const picked = () => sel.size && listOn() ? [...sel] : T ? [T.row] : [];
const role = () => V.kind === 'cat' ? 'inbox' : V.kind === 'f' ? folder(V.arg).role : '';
const jobOf = r => S.jobs.find(j => j.mid === r.mid);

const sepr = () => h('i.sepr');
function tools(list, inThread) {
  const r = inThread ? folder(T.row.f).role : role(), un = list.some(x => x.unread), adv = mem.get('adv', false) && !['trash', 'junk', 'sent', 'drafts', 'scheduled'].includes(r);
  return [
    r === 'scheduled' ? null : r === 'trash' || r === 'junk' || r === 'archive' ? ib('inbox', r === 'junk' ? 'Not spam' : 'Move to Inbox', () => act('inbox', list)) : r === 'snoozed' ? ib('inbox', 'Unsnooze', () => act('unsnooze', list)) : !['drafts', 'sent'].includes(r) && ib('archive', 'Archive', () => act('archive', list)),
    !['junk', 'drafts', 'sent', 'scheduled'].includes(r) && ib('spam', 'Report spam', () => act('spam', list)),
    r === 'scheduled' ? null : ['trash', 'junk', 'drafts'].includes(r) ? ib('trash', 'Delete forever', () => act('forever', list)) : ib('trash', 'Delete', () => act('trash', list)),
    r !== 'drafts' && r !== 'scheduled' && [sepr(), ib(un && !inThread ? 'open' : 'mail', un && !inThread ? 'Mark as read' : 'Mark as unread', () => { act(un && !inThread ? 'read' : 'unread', list); if (inThread) backToList(); }),
    adv && [ib('clock', 'Snooze', e => snoozeMenu(e.currentTarget, list)), ib('addtask', 'Add to Tasks', () => addTasks(list)), sepr()],
    ib('move', 'Move to', e => moveMenu(e.currentTarget, list)), adv && ib('tag', 'Labels', e => labelMenu(e.currentTarget, list)), ib('more', 'More email options', e => pop(e.currentTarget, moreItems(list, inThread, e.currentTarget, r)))]];
}
function addTasks(list) { list.forEach(r => S.pad.tasks.unshift({ t: r.subj || '(no subject)', due: '', done: false, link: '#' + ['all', '', 0, r.f, r.u.join('.')].map(encodeURIComponent).join('/') })); savePad(); toast('Added to Tasks', 'View', () => isPhone() ? padDlg('tasks') : openRail('tasks', 1)); }
function moreItems(list, inT, a, r) {
  const imp = list.every(x => x.imp), st = list.every(x => x.star), one = list.length === 1 && (list[0].ppl.find(x => !mine(x)) || list[0].ppl[0]), un = list.some(x => x.unread), rd = list.some(x => !x.unread), adv = mem.get('adv', false);
  return [!inT && [un && it('open', 'Mark as read', () => act('read', list)), un && rd && it('mail', 'Mark as unread', () => act('unread', list))], !['trash', 'junk', 'snoozed', 'sent'].includes(r) && it('clock', 'Snooze', () => snoozeMenu(a, list)), it('addtask', 'Add to Tasks', () => addTasks(list)), list.length === 1 && it('cal', 'Create event', () => eventDlg(list[0])), h('hr'),
    !inT && [it('imp', imp ? 'Mark as not important' : 'Mark as important', () => act('imp', list, { on: !imp })), it('star', st ? 'Remove star' : 'Add star', () => act('star', list, { on: !st }))],
    it('tag', 'Label as', () => labelMenu(a, list), '\u25B8'), one && it('filter', 'Filter messages like these', () => filterDlg({ from: one.a })), it('mute', 'Mute', () => act('mute', list)), !inT && list.length === 1 && it('fwd', 'Forward as attachment', () => fwdAtt(list[0])), !isPhone() && [h('hr'), it('refresh', adv ? 'Switch to simple toolbar' : 'Switch to advanced toolbar', () => { mem.set('adv', !adv); redraw(); })]];
}
const catItems = list => ['primary', ...S.set.tabs].filter(c => c !== curCat()).map(c => it(CATS[c][0], c === 'primary' ? 'Primary' : CATS[c][1], () => act('cat', list, { cat: c })));
const curCat = () => S.set.inbox !== 'default' ? '' : V.kind === 'cat' ? V.arg : V.kind === 'f' && V.arg === 'INBOX' ? 'primary' : '';
function rowMenu(x, r) {
  if (!sel.has(r)) { sel.clear(); drawList(); } const l = sel.size ? [...sel] : [r], R = folder(r.f).role, a = r.ppl.find(b => !mine(b)) || r.ppl[0], one = l.length === 1, live = ['inbox', '', 'archive', 'snoozed'].includes(R);
  if (R === 'scheduled') return;
  const at = { getBoundingClientRect: () => ({ left: x.clientX, top: x.clientY, bottom: x.clientY }) }, first = (all, f) => async () => { try { const m = (await api('thread', { f: r.f, u: r.u })).msgs.filter(y => !y.draft).at(-1); m.imgOk = 1; f ? forward(m) : reply(m, all, true); } catch (e) { fail(e); } };
  pop(at, [one && R !== 'drafts' && [it('reply', 'Reply', first(false)), it('rall', 'Reply all', first(true)), it('fwd', 'Forward', first(0, 1)), it('clip', 'Forward as attachment', () => fwdAtt(r)), h('hr')],
    live && R !== 'archive' && it('archive', 'Archive', () => act('archive', l)), !['inbox', '', 'drafts', 'sent'].includes(R) && it('inbox', 'Move to Inbox', () => act('inbox', l)), it('trash', 'Delete', () => act(['trash', 'junk', 'drafts'].includes(R) ? 'forever' : 'trash', l)), it(r.unread ? 'open' : 'mail', r.unread ? 'Mark as read' : 'Mark as unread', () => act(r.unread ? 'read' : 'unread', l)),
    live && R !== 'snoozed' && it('clock', 'Snooze', () => snoozeMenu(at, l)), live && it('addtask', 'Add to Tasks', () => addTasks(l)), h('hr'),
    R === 'inbox' && S.set.tabs.length > 0 && it('all', 'Move to tab', () => pop(at, [h('div.hd', null, 'Move to tab'), catItems(l)]), '\u25B8'), it('move', 'Move to', () => moveMenu(at, l)), it('tag', 'Label as', () => labelMenu(at, l)), live && it('mute', 'Mute', () => act('mute', l)), h('hr'),
    one && a && it('search', 'Find emails from ' + nm(a), () => go('q', 'from:' + a.a)), one && it('newwin', 'Open in new window', () => newWin(r))]);
}
const newWin = r => window.open(location.pathname + location.search + '#' + ['all', '', 0, r.f, r.u.join('.')].map(encodeURIComponent).join('/'), '_blank', 'popup,width=960,height=760');
async function fwdAtt(r) { try { const x = await api('attach', { f: r.f, u: r.u.at(-1) }); compose({ subject: pre('Fwd', r.subj), files: [x.file] }); } catch (e) { fail(e); } }
function tabsBar() {
  const c = curCat(); if (!c || !S.set.tabs.length) return null;
  return h('div.cats', { role: 'tablist' }, ['primary', ...Object.keys(CATS).filter(k => S.set.tabs.includes(k))].map(k => { const x = tabN[k] || { n: 0 }, n = k === 'primary' || k === c ? 0 : x.n;
    const e = h('button', { role: 'tab', 'aria-selected': String(k === c), cls: k + (k === c ? ' on' : ''), onclick: () => k === 'primary' ? go('f', 'INBOX') : go('cat', k) }, ic(CATS[k][0], 'fill'), h('div', null, h('b', null, CATS[k][1]), n > 0 && h('em', null, (n > 50 ? 50 : n) + ' new'), n > 0 && x.t && h('small', null, x.t)));
    e.addEventListener('dragover', x => { if (x.dataTransfer.types.includes('text/xmail')) x.preventDefault(); }); e.addEventListener('drop', x => { x.preventDefault(); if (k !== c) act('cat', picked(), { cat: k }); }); return e; }));
}
function qChips() {
  if (V.kind !== 'q') return null; const q = V.arg, tog = (t, l) => { const on = q.includes(t); return h('button.chip', { cls: on ? 'on' : '', 'aria-pressed': String(on), onclick: () => go('q', on ? q.replace(t, '').replace(/\s+/g, ' ').trim() || 'in:anywhere' : q + ' ' + t) }, l); };
  return h('div.qch', null, tog('has:attachment', 'Has attachment'), tog('is:unread', 'Unread'), tog('newer_than:7d', 'Last 7 days'), tog('newer_than:1y', 'Last year'), tog('from:' + S.user, 'From me'), tog('to:' + S.user, 'To me'), tog('is:starred', 'Starred'), h('button.btn.txt', { onclick: () => filterDlg({ q }) }, 'Create filter'));
}
function drawList(err) {
  const n = sel.size, all = rows.length && n === rows.length, size = S.set.page, from = V.page * size, r = role();
  const ck = h('input', { type: 'checkbox', 'aria-label': 'Select all', checked: !!all, onchange: () => { sel = new Set(ck.checked ? rows : []); drawList(); } }); ck.indeterminate = n > 0 && !all;
  const bar = h('div.bar', { role: 'toolbar' }, n && isPhone() ? ib('x', 'Clear selection', () => { sel.clear(); drawList(); }) : [h('label.ck', null, ck), h('button.ib.car', { title: 'Select', 'aria-label': 'Select', onclick: e => { const p = (t, f) => it(null, t, () => { sel = new Set(rows.filter(f)); drawList(); }); pop(e.currentTarget, [p('All', () => 1), p('None', () => 0), p('Read', x => !x.unread), p('Unread', x => x.unread), p('Starred', x => x.star), p('Unstarred', x => !x.star)]); } }, ic('caret'))],
    n ? [isPhone() && h('span.cnt', null, String(n)), ...tools([...sel])] : [ib('refresh', 'Refresh', () => { load(); tick(); }), ib('more', 'More email options', e => pop(e.currentTarget, [(V.kind === 'f' || V.kind === 'cat') && it('open', 'Mark all as read', async () => { try { const x = await api('readall', { f: V.kind === 'cat' ? 'INBOX' : folder(V.arg).id, cat: curCat() }); toast(x.n ? x.n + ' messages marked as read' : 'Everything is already read'); load(true); tick(); } catch (y) { fail(y); } }), (V.kind === 'f' || V.kind === 'cat') && it(unreadOnly ? 'check' : 'mail', 'Show unread only', () => { unreadOnly = !unreadOnly; load(); }), h('hr'), h('div.hd', null, 'Select messages to see more actions')])),
      (r === 'trash' || r === 'junk') && rows.length > 0 && h('button.btn.txt', { onclick: () => confirmDlg(`Empty ${ROLE[r]}?`, 'All messages here will be deleted forever. This cannot be undone.', 'Delete forever', async () => { await api('empty', { f: V.arg }); load(); tick(); }) }, 'Empty ' + ROLE[r])],
    h('div.sp'), total > 0 && !(n && isPhone()) && [h('span.cnt', null, `${from + 1}\u2013${Math.min(from + size, total).toLocaleString()} of ${total.toLocaleString()}`), h('button.ib', { 'aria-label': 'Newer', title: 'Newer', disabled: !V.page, onclick: () => go(V.kind, V.arg, V.page - 1) }, ic('left')), h('button.ib', { 'aria-label': 'Older', title: 'Older', disabled: from + size >= total, onclick: () => go(V.kind, V.arg, V.page + 1) }, ic('right'))]);
  const lk = V.kind + '/' + V.arg + '/' + V.page, old = $('.scroll', lh), top = old && old.dataset.k === lk ? old.scrollTop : 0;
  const box = h('div.scroll', { 'data-k': lk }, h('div.ptr', null, ic('refresh')));
  if (loading) for (let i = 0; i < 12; i++) box.append(h('div.sk'));
  else if (!rows.length) box.append(h('div.empty', null, ic(err ? 'refresh' : V.kind === 'q' ? 'search' : RICON[r] || 'mail'), h('div', null, err || (V.kind === 'q' ? 'No messages matched your search' : unreadOnly ? 'No unread messages' : r === 'inbox' ? curCat() && S.set.tabs.length ? `No conversations in ${CATS[curCat()][1]}` : 'Your inbox is empty' : 'Nothing in ' + title())), err && h('button.btn.alt', { onclick: () => load() }, 'Try again')));
  else { let g = -1; const L = { important: ['Important and unread', 'Everything else'], unread: ['Unread', 'Everything else'], starred: ['Starred', 'Everything else'], priority: ['Important and unread', 'Starred', 'Everything else'] }[S.set.inbox];
    rows.forEach((x, i) => { if (secs && L && x.g !== g) { g = x.g; box.append(h('div.sec', null, L[g], h('small', null, secs[g].toLocaleString()))); } box.append(rowEl(x, i)); }); }
  if (!loading && !isPhone()) { const q = S.quota; box.append(h('div.foot', null, q && q.max ? h('div', { style: 'width:190px' }, h('div.quota', null, h('i', null, h('b', { style: `width:${Math.min(100, q.used / q.max * 100)}%` })), `${bytes(q.used * 1024)} of ${bytes(q.max * 1024)} used`)) : h('div'), h('div', null, S.brand), h('div', null, h('button', { onclick: webtools }, 'cPanel webmail tools')))); }
  lh.replaceChildren(...[bar, tabsBar(), qChips(), box].filter(Boolean)); box.scrollTop = top; pull(box);
  box.addEventListener('scroll', () => $('.fab').classList.toggle('s', box.scrollTop > 60), { passive: true });
}
function fico(n) { const x = (n.split('.').pop() || '').toLowerCase(), [c, t] = x === 'pdf' ? ['#ea4335', 'PDF'] : /^(png|jpe?g|gif|webp|svg|heic|bmp)$/.test(x) ? ['#d93025', 'IMG'] : /^(xlsx?|csv|ods)$/.test(x) ? ['#0f9d58', 'X'] : /^(pptx?|odp)$/.test(x) ? ['#f4b400', 'P'] : /^(zip|rar|7z|gz|tar)$/.test(x) ? ['#5f6368', 'ZIP'] : /^(mp3|wav|mp4|mov|ogg)$/.test(x) ? ['#a142f4', '\u25B6'] : ['#4285f4', /^(docx?|odt|rtf)$/.test(x) ? 'W' : '\u2261']; return h('i.fi', { style: 'background:' + c }, t); }
function rowEl(r, i) {
  const out = r.out, j = jobOf(r), many = r.ppl.length > 1;
  const names = r.ppl.length ? r.ppl.map(a => mine(a) ? 'me' : many ? nm(a).split(/[\s,]+/)[0] : nm(a)).join(', ') : '(no recipient)';
  const dr = folder(r.f).role === 'drafts';
  const ck = h('input', { type: 'checkbox', checked: sel.has(r), 'aria-label': 'Select', onclick: e => { e.stopPropagation(); if (e.shiftKey && cur >= 0) { const [a, b] = [Math.min(cur, i), Math.max(cur, i)]; rows.slice(a, b + 1).forEach(x => ck.checked ? sel.add(x) : sel.delete(x)); } else ck.checked ? sel.add(r) : sel.delete(r); cur = i; drawList(); } });
  const e = h('div.row', { cls: `${r.unread ? 'un ' : ''}${sel.has(r) ? 'sel ' : ''}${cur === i ? 'cur ' : ''}${r.att ? 'hasatt' : ''}`, tabindex: '-1', draggable: !isPhone(), onclick: x => { if (e.held) { e.held = 0; return; } if (isPhone() && sel.size) { toggle(r, i); return; } cur = i; openRow(r); } },
    h('label.ck', { onclick: x => x.stopPropagation() }, ck), h('span', { style: 'display:contents', onclick: x => { if (isPhone()) { x.stopPropagation(); toggle(r, i); } } }, avatar(r.ppl.find(a => !mine(a)) || r.ppl[0], isPhone() && folder(r.f).role !== 'junk')),
    h('button.st', { cls: r.star ? 'on' : '', title: r.star ? 'Remove star' : 'Star', 'aria-label': r.star ? 'Remove star' : 'Star', onclick: x => { x.stopPropagation(); act('star', [r], { on: !r.star }); } }, ic('star', 'fill')),
    S.set.markers && h('button.st.im', { cls: r.imp ? 'on' : '', title: r.imp ? 'Important' : 'Mark as important', 'aria-label': 'Important', onclick: x => { x.stopPropagation(); act('imp', [r], { on: !r.imp }); } }, ic('imp', 'fill')),
    h('div.who', null, dr ? h('b.draft', null, 'Draft') : h('b', null, (out ? 'To: ' : '') + names), r.n > 1 && h('small', null, r.n)),
    h('div.txt', null, V.kind !== 'f' && !['inbox', ''].includes(folder(r.f).role) && h('span.lb', { style: 'background:var(--hover);color:var(--dim)' }, fname(folder(r.f))), ...labelChips(r.labels),
      h('div.line', null, h('span.subj', null, r.subj || '(no subject)'), S.set.snippets && h('span.snip', null, r.snip && h('span.sep', null, ' - '), r.snip)),
      S.set.density === 'default' && r.files.length > 0 && h('div.fch', null, r.files.slice(0, 3).map(f => h('span', { title: f }, fico(f), h('u', null, f))), r.files.length > 3 && h('span', null, '+' + (r.files.length - 3)))),
    r.att && (S.set.density !== 'default' || !r.files.length) && h('span.clip', { title: 'Has attachment' }, ic('clip')),
    j ? h('span.dt.due', null, j.failed ? 'Not sent' : longDate(j.due).replace(/^\w+, /, '')) : h('span.dt', { title: longDate(r.date) }, shortDate(r.date)),
    S.set.hover && h('div.hov', null, hover(r)));
  if (r.files.length && S.set.density === 'default') e.classList.add('tall');
  e.addEventListener('dragstart', x => { if (!sel.has(r)) sel = new Set([r]); x.dataTransfer.setData('text/xmail', '1'); x.dataTransfer.effectAllowed = 'move'; });
  swipe(e, r, i); return e;
}
function hover(r) {
  const R = folder(r.f).role, stop = f => e => { e.stopPropagation(); f(e); };
  if (R === 'scheduled') return [];
  return [r.unsub && ['inbox', ''].includes(R) && h('button.us', { onclick: stop(() => unsub(r.unsub)) }, 'Unsubscribe'), !['trash', 'junk', 'drafts', 'archive', 'sent', 'snoozed'].includes(R) && ib('archive', 'Archive', stop(() => act('archive', [r])), 'sm'), ib('trash', 'Delete', stop(() => act(['trash', 'junk', 'drafts'].includes(R) ? 'forever' : 'trash', [r])), 'sm'),
    R !== 'drafts' && ib(r.unread ? 'open' : 'mail', r.unread ? 'Mark as read' : 'Mark as unread', stop(() => act(r.unread ? 'read' : 'unread', [r])), 'sm'), ['inbox', ''].includes(R) && ib('clock', 'Snooze', stop(e => snoozeMenu(e.currentTarget, [r])), 'sm')];
}
function toggle(r, i) { sel.has(r) ? sel.delete(r) : sel.add(r); cur = i; drawList(); }
function openRow(r) { folder(r.f).role === 'drafts' ? editDraft(r.f, r.u.at(-1)) : go(V.kind, V.arg, V.page, r.f, r.u); }

// touch: swipe a row, hold to select, pull to refresh
function swipe(e, r, i) {
  let x0, y0, dx = 0, on = 0, t;
  e.addEventListener('touchstart', v => { x0 = v.touches[0].clientX; y0 = v.touches[0].clientY; dx = 0; on = 0; t = setTimeout(() => { e.held = 1; navigator.vibrate && navigator.vibrate(12); toggle(r, i); }, 480); }, { passive: true });
  e.addEventListener('touchmove', v => {
    dx = v.touches[0].clientX - x0; const dy = v.touches[0].clientY - y0;
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) clearTimeout(t);
    if (!on) on = Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.6 ? 1 : Math.abs(dy) > 10 ? -1 : 0;
    if (on === 1 && S.set.swipe && !['drafts', 'scheduled', 'trash', 'junk'].includes(folder(r.f).role)) { e.style.transform = `translateX(${dx}px)`; e.style.boxShadow = `${dx > 0 ? -400 : 400}px 0 0 ${dx > 0 ? '#15803d' : '#c5291c'}`; }
  }, { passive: true });
  const end = () => { clearTimeout(t); if (e.style.transform) { e.style.transform = e.style.boxShadow = ''; if (Math.abs(dx) > Math.min(130, innerWidth * .33)) act(dx > 0 ? 'archive' : 'trash', [r]); e.held = 1; setTimeout(() => { e.held = 0; }, 60); } };
  e.addEventListener('touchend', end); e.addEventListener('touchcancel', () => { dx = 0; end(); });
  e.addEventListener('contextmenu', v => { v.preventDefault(); if (!isPhone()) rowMenu(v, r); });
}
function pull(b) {
  let y = 0, d = 0; const p = b.firstChild;
  b.addEventListener('touchstart', e => { y = b.scrollTop <= 0 ? e.touches[0].clientY : 0; d = 0; }, { passive: true });
  b.addEventListener('touchmove', e => { if (y && b.scrollTop <= 0) { d = Math.max(0, e.touches[0].clientY - y - 10); p.style.height = Math.min(64, d / 2) + 'px'; } }, { passive: true });
  b.addEventListener('touchend', () => { if (d > 110) { p.firstChild.classList.add('spin'); load(true).then(() => tick()); } else p.style.height = ''; });
}

// ---------- actions ----------
const items = l => l.map(r => ({ f: r.f, u: r.u }));
async function act(what, list, o = {}) {
  if (!list.length) return;
  if (what === 'forever') return confirmDlg('Delete forever?', `${list.length > 1 ? list.length + ' conversations' : 'This message'} will be deleted. This cannot be undone.`, 'Delete forever', () => run());
  return run();
  async function run() {
    const n = list.length, many = n > 1 ? n + ' conversations ' : '';
    try {
      if (what === 'cat') {
        const before = rows; if (curCat()) rows = rows.filter(r => !list.includes(r)); sel.clear(); if (listOn()) drawList();
        try { await api('cat', { items: items(list), cat: o.cat }); } catch (e) { rows = before; throw e; }
        const a = list[0].ppl.find(x => !mine(x)); toast('Moved to ' + CATS[o.cat][1], a && list.length === 1 ? 'Always do this for ' + nm(a).slice(0, 22) : null, async () => { try { await save({ always: { a: a.a, cat: o.cat } }); toast('Later messages will go to ' + CATS[o.cat][1]); } catch (e) { fail(e); } }); load(true); return;
      }
      if (['read', 'unread', 'star', 'label', 'imp'].includes(what)) {
        const add = what === 'read' ? ['read'] : what === 'star' && o.on ? ['star'] : what === 'imp' && o.on ? ['important'] : o.add || [], del = what === 'unread' ? ['read'] : what === 'star' && !o.on ? ['star'] : what === 'imp' && !o.on ? ['important'] : o.del || [];
        list.forEach(r => { if (what === 'read') r.unread = false; if (what === 'unread') r.unread = true; if (what === 'star') r.star = o.on; if (what === 'imp') r.imp = o.on; if (what === 'label') r.labels = [...new Set([...r.labels, ...add])].filter(x => !del.includes(x)); });
        if (listOn()) drawList(); if (T && list.includes(T.row) && what !== 'unread' && what !== 'read') { if (what === 'star' && T.msgs) T.msgs.forEach((m, i) => { m.star = o.on ? m.star || i === T.msgs.length - 1 : false; }); drawThread(); }
        // Starring marks only the newest message, like Gmail. Removing a star clears all of them.
        await api('flag', { items: what === 'star' && o.on || what === 'unread' ? list.map(r => ({ f: r.f, u: r.u.slice(-1) })) : items(list), add, del });
        if (what === 'label') toast(add.length ? 'Label added' : 'Label removed'); if (what === 'read' || what === 'unread') tick(); return;
      }
      const inT = !!T && list.includes(T.row), at = T ? rows.indexOf(T.row) : -1, before = [...rows]; rows = rows.filter(r => !list.includes(r) && !(inT && r.f === T.row.f && r.u.some(u => T.row.u.includes(u)))); total = Math.max(0, total - n); list.forEach(r => sel.delete(r)); cur = Math.min(cur, rows.length - 1);
      if (inT) S.set.advance === 'next' && at >= 0 && rows[at] ? openRow(rows[at]) : backToList(); if (listOn()) drawList();
      try {
        if (what === 'forever') { await api('delete', { items: items(list) }); toast(many + 'Deleted forever'); }
        else if (what === 'snooze') { await api('snooze', { items: items(list), until: o.until }); toast('Snoozed until ' + longDate(o.until)); }
        else if (what === 'unsnooze') { await api('unsnooze', { items: items(list) }); toast('Moved to Inbox'); }
        else if (what === 'mute') { await api('mute', { items: items(list) }); toast(many ? many + 'muted' : 'Conversation muted. New replies will skip the inbox.'); }
        else {
          const to = { archive: 'archive', trash: 'trash', spam: 'junk', inbox: 'inbox', move: o.to }[what], r = await api('move', { items: items(list), to });
          const msg = { archive: 'archived', trash: 'moved to Trash', spam: 'reported as spam', inbox: 'moved to Inbox', move: 'moved to ' + fname(folder(o.to)) }[what];
          const text = many ? many + msg : msg[0].toUpperCase() + msg.slice(1);
          r.items.length ? toast(text, 'Undo', async () => { try { for (const x of r.items) await api('move', { items: [{ f: x.f, u: x.u }], to: x.from }); load(true); tick(); } catch (e) { fail(e); } }) : toast(text);
        }
      } catch (e) { rows = before; if (listOn()) drawList(); throw e; }
      if (!byRole({ archive: 'archive', trash: 'trash', spam: 'junk', snooze: 'snoozed' }[what] || 'inbox') || rows.length < 5) load(true);
      tick();
    } catch (e) { fail(e); load(true); }
  }
}
function moveMenu(a, list) {
  const t = S.folders.filter(f => f.sel && ['', 'inbox', 'archive', 'trash', 'junk'].includes(f.role) && f.id !== list[0].f);
  pop(a, [curCat() && S.set.tabs.length > 0 && [h('div.hd', null, 'Move to tab'), catItems(list)], h('div.hd', null, 'Move to'), t.map(f => it(RICON[f.role] || 'folder', fname(f), () => act('move', list, { to: f.id }))), h('hr'), it('plus', 'New folder', () => newFolder(id => act('move', list, { to: id })))]);
}
function labelMenu(a, list) {
  pop(a, [h('div.hd', null, 'Labels'), S.set.labels.map(l => { const on = list.every(r => r.labels.includes(l.id)); return h('button.it', { role: 'menuitemcheckbox', 'aria-checked': String(on), onclick: () => { closePop(); act('label', list, on ? { del: [l.id] } : { add: [l.id] }); } }, h('i.dot', { style: `background:${l.color};width:12px;height:12px;border-radius:4px` }), h('span', null, l.name), on && ic('check')); }), S.set.labels.length > 0 && h('hr'), it('plus', 'New label', () => editLabel(null, l => act('label', list, { add: [l.id] })))]);
}
function timeMenu(a, head, fn) {
  const now = new Date(), at = (d, H) => { const x = new Date(now); x.setDate(x.getDate() + d); x.setHours(H, 0, 0, 0); return x; }, o = [];
  if (now.getHours() < 17) o.push(['Later today', at(0, 18)]);
  o.push(['Tomorrow morning', at(1, 8)], ['Tomorrow afternoon', at(1, 13)]); const sat = (6 - now.getDay() + 7) % 7, mon = (1 - now.getDay() + 7) % 7 || 7;
  if (sat > 1) o.push(['This weekend', at(sat, 8)]); if (mon > 1) o.push(['Monday morning', at(mon, 8)]);
  const i = h('input', { type: 'datetime-local', 'aria-label': 'Date and time' }), t = new Date(now.getTime() + 36e5 - now.getTimezoneOffset() * 6e4); i.value = t.toISOString().slice(0, 16);
  pop(a, [h('div.hd', null, head), o.map(([n, d]) => it('clock', n, () => fn(Math.floor(d / 1e3)), fmt(d, { weekday: 'short', hour: 'numeric', minute: '2-digit' }))), h('hr'), h('div.pad', null, i, h('button.btn', { style: 'margin-top:8px', onclick: () => { const v = Math.floor(new Date(i.value) / 1e3); if (!(v > Date.now() / 1e3)) return toast('Pick a time in the future'); closePop(); fn(v); } }, 'Set time'))]);
}
const snoozeMenu = (a, l) => timeMenu(a, 'Snooze until', until => act('snooze', l, { until }));

// ---------- conversation ----------
async function openThread(id) {
  const my = ++tseq, v = V;
  const row = rows.find(r => r.f === v.tf && r.u.at(-1) === v.tu.at(-1)) || { f: v.tf, u: v.tu, subj: '', labels: [], ppl: [], n: 1, files: [] };
  T = { row, id, msgs: null }; drawThread();
  try {
    const r = await api('thread', { f: v.tf, u: v.tu }); if (my !== tseq) return;
    const ms = r.msgs, lastRe = ms.at(-1); ms.forEach(m => { m.exp = m === lastRe || !m.seen; });
    row.subj = ms[0].subj; row.labels = [...new Set(ms.flatMap(m => m.labels))]; row.star = ms.some(m => m.star); row.imp = ms.some(m => m.imp); if (!row.ppl.length) row.ppl = ms.flatMap(m => m.from).slice(-1); T.msgs = ms; drawThread();
    const un = ms.filter(m => !m.seen); row.unread = false; if (split()) drawList();
    if (un.length) { const g = {}; un.forEach(m => (g[m.f] ||= []).push(m.u)); await api('flag', { items: Object.entries(g).map(([f, u]) => ({ f, u })), add: ['read'] }); tick(); }
  } catch (e) { if (my !== tseq) return; fail(e); backToList(); load(true); }
}
function drawThread() {
  const r = T.row, i = rows.indexOf(r), nav = d => { const x = rows[i + d]; x && openRow(x); }, j = S.jobs.find(x => T.msgs && T.msgs.some(m => m.mid === x.mid));
  const old = $('.scroll', tho), top = T.drawn && old ? old.scrollTop : 0; T.drawn = !!T.msgs;
  const box = h('div.scroll');
  if (!T.msgs) for (let k = 0; k < 5; k++) box.append(h('div.sk'));
  else {
    const last = T.msgs.filter(m => !m.draft).at(-1), who = last && rcpts(last, true);
    const chip = (t, st, x, f) => h('span.lb', { style: st }, t, f && h('button', { title: x, 'aria-label': x, onclick: f }, '\u00D7')), fr = folder(r.f);
    box.append(h('div.th', null, h('div.h1', null, h('h1', null, r.subj || '(no subject)', S.set.markers && h('button.st.im', { cls: r.imp ? 'on' : '', title: 'Important', 'aria-label': 'Important', onclick: () => act('imp', [r], { on: !r.imp }) }, ic('imp', 'fill')), chip(fname(fr), 'background:var(--chip);color:var(--dim)', 'Remove from Inbox', fr.role === 'inbox' && (() => act('archive', [r]))),
        S.set.labels.filter(l => r.labels.includes(l.id)).map(l => chip(l.name, `background:${l.color};color:${ink(l.color)}`, 'Remove label ' + l.name, () => act('label', [r], { del: [l.id] })))), !isPhone() && [ib('print', 'Print all', () => printAll()), ib('newwin', 'In new window', () => newWin(r))]),
      j && h('div.note', { style: 'margin-left:58px' }, ic('clock'), j.t === 'send' ? (j.failed ? 'This message could not be sent: ' + j.error : 'Will be sent ' + longDate(j.due)) : 'Snoozed until ' + longDate(j.due),
        j.t === 'send' ? h('button', { onclick: async () => { try { const x = await api('unschedule', { mid: j.mid }); await tick(); backToList(); load(true); x.u && editDraft(x.f, x.u); } catch (e) { fail(e); } } }, 'Cancel and edit') : h('button', { onclick: () => act('unsnooze', [r]) }, 'Unsnooze')),
      T.msgs.map(msgEl),
      last && !(j && j.t === 'send') && h('div.rb', null, h('button.btn.alt', { onclick: () => reply(last) }, ic('reply'), 'Reply'), who.to.length + who.cc.length > 1 && h('button.btn.alt', { onclick: () => reply(last, true) }, ic('rall'), 'Reply all'), h('button.btn.alt', { onclick: () => forward(last) }, ic('fwd'), 'Forward')), h('div.inl', null, avatar({ n: S.set.name, a: S.user }))));
  }
  const mount = () => wins.filter(w => w.inline === T.id).forEach(w => { const x = $('.inl', tho); if (x) { x.append(w.el); $('.rb', tho).hidden = true; } });
  tho.replaceChildren(h('div.bar', { role: 'toolbar' }, ib('back', 'Back to ' + title(), backToList, 'bk'), T.msgs && tools([r], true), h('div.sp'), i >= 0 && !isPhone() && !split() && [h('span.cnt', null, `${V.page * S.set.page + i + 1} of ${total.toLocaleString()}`), h('button.ib', { title: 'Newer', 'aria-label': 'Newer', disabled: i < 1, onclick: () => nav(-1) }, ic('left')), h('button.ib', { title: 'Older', 'aria-label': 'Older', disabled: i >= rows.length - 1, onclick: () => nav(1) }, ic('right'))]), box);
  mount(); box.scrollTop = top;
}
function msgEl(m) {
  const from = m.from[0] || { n: '', a: 'unknown' }, el = h('section.msg'), open = m.exp;
  const list = l => l.map(a => mine(a) ? 'me' : nm(a)).join(', ');
  const plain = m._t ??= (new DOMParser().parseFromString(m.html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/</g, ' <'), 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  el.append(h('div.mh', { onclick: () => { if (m.draft) return editDraft(m.f, m.u); if (getSelection().toString()) return; m.exp = !m.exp; el.replaceWith(msgEl(m)); } }, avatar(from, folder(m.f).role !== 'junk', m.pic, m.ok),
    h('div.in', null, h('div.nm', null, m.draft ? h('span.draft', null, 'Draft') : from.n || from.a, open && from.n && h('span.em', null, '<' + from.a + '>'), open && m.unsub && h('button.uns', { onclick: e => { e.stopPropagation(); unsub(m.unsub); } }, 'Unsubscribe')), open ? h('div.to', null, 'to ' + (list([...m.to, ...m.cc]) || 'undisclosed recipients'), ' ', h('button.dtb', { 'aria-label': 'Show details', title: 'Show details', onclick: e => { e.stopPropagation(); details(e.currentTarget, m); } }, ic('caret'))) : h('div.to', null, plain)),
    h('div.rt', null, m.atts.length > 0 && !open && ic('clip'), h('span', { title: longDate(m.date) }, isPhone() ? shortDate(m.date) : msgDate(m.date)),
      open && [h('button.st', { cls: m.star ? 'on' : '', 'aria-label': 'Star', title: 'Star', onclick: async e => { e.stopPropagation(); m.star = !m.star; e.currentTarget.classList.toggle('on', m.star); T.row.star = T.msgs.some(x => x.star); try { await api('flag', { items: [{ f: m.f, u: [m.u] }], [m.star ? 'add' : 'del']: ['star'] }); } catch (x) { fail(x); } } }, ic('star', 'fill')),
        !isPhone() && ib('reply', 'Reply', e => { e.stopPropagation(); reply(m, S.set.replyAll); }), ib('more', 'More', e => { e.stopPropagation(); msgMenu(e.currentTarget, m); })])));
  if (!open) return el;
  const b = h('div.mb'); el.append(b);
  const junk = folder(m.f).role === 'junk';
  if (junk) b.append(h('div.note', null, ic('spam'), 'This message is in Spam. Be careful with its links and attachments.'));
  const ok = m.img || (!junk && (S.set.images === 'always' || S.set.trusted.includes(from.a.toLowerCase())));
  if (m.remote && !ok) b.append(h('div.note', null, ic('image'), 'Images are hidden to protect your privacy.', h('button', { onclick: () => { m.img = 1; el.replaceWith(msgEl(m)); } }, 'Show images'), !junk && h('button', { onclick: async () => { m.img = 1; el.replaceWith(msgEl(m)); try { await save({ trust: from.a }); } catch (e) { fail(e); } } }, 'Always from ' + from.a)));

  m.imgOk = ok; b.append(bodyFrame(m, ok));
  if (m.atts.length) b.append(h('div.atts', null, m.atts.map((a, n) => {
    const u = attUrl(m, a), img = /^image\/(png|jpe?g|gif|webp)$/.test(a.type) && a.size < 3e6, view = kindOf(a) !== '';
    const open = e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); viewer(m.atts.map(x => ({ ...x, u: attUrl(m, x) })), n); };
    return h('a.att', { href: view ? u + '&in=1' : u, target: '_blank', rel: 'noopener', title: a.name, onclick: open }, h('div.pv', null, img ? h('img', { src: u + '&in=1', loading: 'lazy', alt: '' }) : (a.name.split('.').pop() || 'file').slice(0, 5).toUpperCase()),
      h('div.nf', null, h('span', null, a.name), h('small', null, bytes(a.size)), h('span.ib.sm', { role: 'button', style: 'flex:none', title: 'Download', onclick: e => { e.preventDefault(); e.stopPropagation(); download(u, a.name); } }, ic('dl'))));
  })));
  return el;
}
const attUrl = (m, a) => `api.php?a=att&f=${encodeURIComponent(m.f)}&u=${m.u}&p=${a.p}`;
const kindOf = a => /^image\/(png|jpe?g|gif|webp|bmp)$/.test(a.type) ? 'img' : a.type === 'application/pdf' ? 'pdf' : (/^text\//.test(a.type) || /\.(txt|csv|log|md|json|xml|ics)$/i.test(a.name)) && a.size < 1e6 ? 'txt' : '';
/** Attachments open over the page: back, name, print, download, zoom, and arrows between files. */
function viewer(list, at) {
  const prev = document.activeElement, stage = h('div.vs'), name = h('span.vn'), icon = h('span.vi'), pct = h('span.vp'); let img = null, z = 1, base = 0, alive = true, gen = 0;
  const cur = () => list[at], shut = () => { if (!alive) return; alive = false; gen++; removeEventListener('popstate', shut); removeEventListener('resize', fit); o.remove(); prev && prev.focus && prev.focus(); };
  // The phone's back button closes the viewer, not the mail.
  const close = () => { if (alive) history.back(); };
  const size = v => { if (!img || !base) return; const B = img.getBoundingClientRect(), s = stage.getBoundingClientRect(), cx = s.left + stage.clientWidth / 2, cy = s.top + stage.clientHeight / 2, fx = B.width ? (cx - B.left) / B.width : .5, fy = B.height ? (cy - B.top) / B.height : .5; z = Math.min(8, Math.max(.25, v)); img.style.width = base * z + 'px'; stage.classList.toggle('big', z > 1); pct.textContent = Math.round(z * 100) + '%'; const N = img.getBoundingClientRect(); stage.scrollLeft += N.left + N.width * fx - cx; stage.scrollTop += N.top + N.height * fy - cy; };
  function fit() { if (!img || !img.naturalWidth) return; const p = isPhone() ? 0 : 140; base = Math.min(img.naturalWidth, stage.clientWidth - p, (stage.clientHeight - (isPhone() ? 0 : 24)) * img.naturalWidth / img.naturalHeight); z = 1; size(1); }
  const none = t => h('div.vx', null, h('b', null, t), h('div', null, h('button.btn', { onclick: () => download(cur().u, cur().name) }, ic('dl'), 'Download'), kindOf(cur()) && h('button.btn.alt', { onclick: () => window.open(cur().u + '&in=1', '_blank', 'noopener') }, ic('newwin'), 'Open')));
  const draw = () => {
    const a = cur(), k = kindOf(a), my = ++gen; img = null; base = 0; stage.classList.remove('big'); stage.scrollTo(0, 0);
    name.textContent = a.name; name.title = a.name; icon.replaceChildren(fico(a.name)); zoom.hidden = k !== 'img'; pb.hidden = k !== 'img' && k !== 'txt'; ob.hidden = !k; L.hidden = at === 0; R.hidden = at === list.length - 1;
    if (k === 'img') { const i = h('img', { alt: a.name, draggable: 'false' }); i.onload = () => { if (my !== gen) return; img = i; fit(); i.style.visibility = ''; }; i.onerror = () => { if (my === gen) stage.replaceChildren(none('This picture could not be shown')); }; i.style.visibility = 'hidden'; stage.replaceChildren(i); i.src = a.u + '&in=1'; }
    else if (k === 'pdf' && !isPhone() && navigator.pdfViewerEnabled !== false) stage.replaceChildren(h('iframe', { src: a.u + '&in=1', title: a.name }));
    else if (k === 'txt') { const p = h('pre', null, 'Loading...'); stage.replaceChildren(p); fetch(a.u).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => { p.textContent = t; }, () => { if (my === gen) stage.replaceChildren(none('This file could not be shown')); }); }
    else stage.replaceChildren(none(k === 'pdf' ? a.name : 'No preview available'));
  };
  const step = d => { if (list[at + d]) { at += d; draw(); o.focus(); } };
  const print = () => { const f = h('iframe', { style: 'position:fixed;left:-9999px;width:800px;height:600px', title: 'Print' }); document.body.append(f); const d = f.contentDocument, go = () => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000); }; if (img) { const i = d.createElement('img'); i.style.maxWidth = '100%'; i.onload = go; i.src = img.src; d.body.append(i); } else { const p = d.createElement('pre'); p.style.whiteSpace = 'pre-wrap'; p.textContent = stage.textContent; d.body.append(p); go(); } };
  const pb = ib('print', 'Print', print), ob = ib('newwin', 'Open in new window', () => window.open(cur().u + '&in=1', '_blank', 'noopener')), L = ib('left', 'Previous', () => step(-1), 'vl'), R = ib('right', 'Next', () => step(1), 'vr');
  const zoom = h('div.vz', null, ib('minus', 'Zoom out', () => size(z / 1.25)), pct, ib('plus', 'Zoom in', () => size(z * 1.25)));
  const o = h('div.vw', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Attachment', tabindex: '-1' }, h('header', null, ib('back', 'Close', close), icon, name, pb, ib('dl', 'Download', () => download(cur().u, cur().name)), ob), stage, L, R, zoom);
  o.addEventListener('keydown', e => {
    e.stopPropagation(); const f = { Escape: close, ArrowLeft: () => step(-1), ArrowRight: () => step(1), '+': () => size(z * 1.25), '=': () => size(z * 1.25), '-': () => size(z / 1.25), '0': fit }[e.key]; if (f && !e.ctrlKey && !e.metaKey) { e.preventDefault(); return f(); }
    if (e.key === 'Tab') { const b = [...o.querySelectorAll('button')].filter(x => x.offsetParent), i = b.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === b.length - 1) { e.preventDefault(); b.at(e.shiftKey ? -1 : 0).focus(); } }
  });
  let dn = null; // drag moves a zoomed picture, a sideways swipe changes the file, a click beside it closes
  stage.addEventListener('pointerdown', e => { dn = { x: e.clientX, y: e.clientY, l: stage.scrollLeft, t: stage.scrollTop, m: 0, k: e.pointerType }; });
  stage.addEventListener('pointermove', e => { if (!dn) return; const x = e.clientX - dn.x, y = e.clientY - dn.y; dn.m = Math.max(dn.m, Math.abs(x), Math.abs(y)); if (z > 1 && dn.k === 'mouse' && e.buttons) { stage.scrollLeft = dn.l - x; stage.scrollTop = dn.t - y; } });
  stage.addEventListener('pointerup', e => { const d = dn; dn = null; if (!d) return; const x = e.clientX - d.x; if (d.k !== 'mouse' && z <= 1 && Math.abs(x) > 60 && Math.abs(e.clientY - d.y) < 60) step(x < 0 ? 1 : -1); else if (d.m < 6 && e.target === stage) close(); });
  stage.addEventListener('dblclick', e => { if (e.target === img) size(z > 1 ? 1 : 2); });
  stage.addEventListener('wheel', e => { if (img && (e.ctrlKey || z <= 1)) { e.preventDefault(); size(z * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); } }, { passive: false });
  document.body.append(o); history.pushState(null, '', location.href); addEventListener('popstate', shut); addEventListener('resize', fit); draw(); o.focus();
}
function details(a, m) {
  const L = l => l.map((x, i) => [i ? ', ' : '', x.n ? [h('b', { style: 'font-weight:' + (l === m.from ? 700 : 400) }, x.n), ' <' + x.a + '>'] : x.a]), rw = (k, ...v) => h('tr', null, h('td', null, k + ':'), h('td', null, v));
  pop(a, h('table.dt2', null, h('tbody', null, rw('from', L(m.from)), rw('reply-to', L(m.replyTo.length ? m.replyTo : m.from)), m.to.length > 0 && rw('to', L(m.to)), m.cc.length > 0 && rw('cc', L(m.cc)), m.bcc.length > 0 && rw('bcc', L(m.bcc)), rw('date', fmt(new Date(m.date * 1e3), { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })), rw('subject', m.subj || '(no subject)'),
    m.list && rw('mailing list', m.list, h('br'), h('button', { onclick: () => { closePop(); filterDlg({ from: (m.from[0] || {}).a }); } }, 'Filter messages from this mailing list')), m.by && rw('mailed-by', m.by), m.signed && rw('signed-by', m.signed), m.tls && rw('security', ic('lock'), ' Standard encryption (TLS)'), rw('size', bytes(m.size)))), 'dtp');
}
function download(u, n) { const a = h('a', { href: u, download: n }); document.body.append(a); a.click(); a.remove(); }
function unsub(u) {
  if (u.startsWith('https:')) return dialog('Unsubscribe', h('p', null, 'This opens the sender\'s website, ' + new URL(u).hostname + ', to finish unsubscribing.'), [['Cancel', () => {}, 'txt'], ['Open website', () => { window.open(u, '_blank', 'noopener,noreferrer'); }]]);
  mailto(u);
}
function mailto(u) { const [a, q] = u.replace(/^mailto:/i, '').split('?'), p = new URLSearchParams(q || ''); compose({ to: parseAddrs(decodeURIComponent(a)), cc: parseAddrs(p.get('cc') || ''), subject: p.get('subject') || '', html: textHtml(p.get('body') || '') }); }
const textHtml = t => { const d = h('div'); t.split('\n').forEach((l, i) => { i && d.append(h('br')); d.append(l); }); return d.innerHTML; };

/** Message HTML lives in a frame without script permission. The parent page only measures it. */
function bodyFrame(m, images, print) {
  const w = h('div'), f = h('iframe', { title: 'Message', sandbox: 'allow-same-origin allow-popups allow-popups-to-escape-sandbox' + (print ? ' allow-modals' : '') });
  // In dark mode a message without colours of its own follows the theme. Designed mail keeps its white page.
  const night = !print && document.documentElement.dataset.theme === 'dark', plain = night && !/color|background|<img|<font|<style/i.test(m.html || ''); if (night) f.className = plain ? 'dk' : 'lt';
  f.srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' data: http: https:; style-src 'unsafe-inline'"><base target="_blank"><style>html,body{margin:0}body{display:flow-root;padding:0;font:13px/1.5 Arial,Helvetica,sans-serif;color:#222;overflow-wrap:anywhere;overflow-x:auto;overflow-y:hidden}img{max-width:100%;height:auto}pre{white-space:pre-wrap}blockquote{margin:0 0 0 .8ex;border-left:2px solid #ccd4e0;padding-left:1ex}a{color:#15c}${plain ? ':root{color-scheme:dark}body{color:#e3e3e3}a{color:#a8c7fa}' : night ? 'body{padding:12px 14px}' : ''}</style></head><body>${m.html || '<i style="color:#667">(no text)</i>'}</body></html>`;
  f.addEventListener('load', () => {
    const d = f.contentDocument; if (!d || !d.body) return;
    if (images) d.querySelectorAll('img[data-xsrc]').forEach(i => { i.src = i.dataset.xsrc; }); else d.querySelectorAll('img[data-xsrc]').forEach(i => { if (+i.getAttribute('width') < 4) i.remove(); });
    if (!print) d.querySelectorAll('img[src^="api.php?a=att"]').forEach(i => { if (i.closest('a')) return; i.style.cursor = 'zoom-in'; i.addEventListener('click', () => i.naturalWidth > 80 && viewer([{ name: i.alt || 'Image', type: 'image/png', u: i.getAttribute('src').replace(/&in=1/, '') }], 0)); });
    let q = null;
    if (!print && T && T.msgs && T.msgs.length > 1) { q = d.querySelector('.gmail_quote') || [...d.querySelectorAll('body>blockquote,body>div>blockquote')].at(-1); const p = q && q.previousElementSibling; if (q && q.textContent.trim().length > 40 && d.body.textContent.trim().length > q.textContent.trim().length + 2) { const hid = [q]; if (p && /:\s*$/.test(p.textContent) && p.textContent.length < 300) hid.push(p); const set = v => hid.forEach(x => { x.style.display = v; }); set('none'); w.append(h('button.dots', { title: 'Show quoted text', 'aria-label': 'Show quoted text', onclick: e => { const sh = q.style.display; set(sh ? '' : 'none'); size(); } }, '•••')); } }
    // A page height of 100% would follow the frame, and the frame follows the page.
    for (const e of [d.documentElement, d.body]) for (const [k, v] of [['height', 'auto'], ['min-height', '0'], ['max-height', 'none']]) e.style.setProperty(k, v, 'important');
    let lw = 0, stuck = 0;
    const tall = () => Math.ceil(d.body.getBoundingClientRect().height) + 4;
    const size = () => { if (!f.isConnected || (stuck && f.clientWidth === lw)) return; const b = d.body; if (f.clientWidth !== lw) { lw = f.clientWidth; b.style.zoom = ''; const s = b.scrollWidth; if (s > lw + 4) b.style.zoom = Math.max(.45, lw / s); } stuck = 0; let H = Math.max(tall(), 30); if (f.style.height === H + 'px') return; f.style.height = H + 'px';
      // Still growing only because the frame grew: settle after a few rounds and let the message scroll.
      for (let i = 0; i < 4; i++) { const n = Math.max(tall(), 30); if (n === H) return; H = n; f.style.height = H + 'px'; }
      stuck = 1; b.style.overflowY = 'auto'; };
    size(); let c = 0; const t = setInterval(() => { size(); if (++c > 25 || !f.isConnected) clearInterval(t); }, 250); f._size = size;
  });
  w.append(f); return w;
}
addEventListener('resize', () => document.querySelectorAll('.mb iframe').forEach(f => f._size && f._size()));
function msgMenu(a, m) {
  const raw = `api.php?a=raw&f=${encodeURIComponent(m.f)}&u=${m.u}`, R = folder(m.f).role;
  const w = rcpts(m, true), fromMe = m.from.some(mine), one = m.from[0] || { n: '', a: '' };
  pop(a, [it('reply', 'Reply', () => reply(m)), w.to.length + w.cc.length > 1 && it('rall', 'Reply all', () => reply(m, true)), it('fwd', 'Forward', () => forward(m)), it('clip', 'Forward as attachment', () => fwdAtt({ f: m.f, u: [m.u], subj: m.subj })), h('hr'),
    !['trash', 'junk', 'scheduled'].includes(R) && it('trash', 'Delete', async () => { try { await api('move', { items: [{ f: m.f, u: [m.u] }], to: 'trash' }); T.msgs = T.msgs.filter(x => x !== m); toast('Moved to Trash'); T.msgs.length ? drawThread() : backToList(); load(true); tick(); } catch (e) { fail(e); } }),
    it('mail', 'Mark as unread', async () => { try { const l = T.msgs.slice(T.msgs.indexOf(m)).filter(x => x.f === m.f); await api('flag', { items: [{ f: m.f, u: l.map(x => x.u) }], del: ['read'] }); T.row.unread = true; if (listOn()) drawList(); backToList(); tick(); } catch (e) { fail(e); } }), h('hr'),
    !fromMe && one.a && R !== 'junk' && [it('block', `Block "${nm(one).slice(0, 30)}"`, () => confirmDlg('Block this sender?', `New messages from ${one.a} will go to Spam.`, 'Block', async () => { await save({ block: one.a }); toast('Sender blocked'); })), it('spam', 'Report spam', () => act('spam', [T.row])), h('hr')],
    it('filter', 'Filter messages like this', () => filterDlg({ from: one.a })), it('print', 'Print', () => printMsg(m)), it('dl', 'Download message', () => download(raw, 'message.eml')), it('code', 'Show original', () => window.open(raw + '&view=1', '_blank', 'noopener')),
    it('person', 'Add sender to contacts', async () => { try { S.contacts = (await api('contact', one)).contacts; toast('Contact saved'); } catch (e) { fail(e); } }), it('search', 'Find emails from sender', () => go('q', 'from:' + one.a))]);
}
const printAll = () => { const e = t => h('i', null, t).innerHTML; printMsg({ ...T.msgs[0], imgOk: 1, from: [], to: [], html: T.msgs.map(m => `<div style="border-top:1px solid #bbb;padding:10px 0"><b>${e(m.from.map(a => a.n || a.a).join(', '))}</b> <small>${e(longDate(m.date))}</small><br><small>To: ${e(m.to.map(a => a.a).join(', '))}</small><br><br>${m.html}</div>`).join('') }); };
function printMsg(m) {
  const e = s => { const d = h('i', null, s); return d.innerHTML; }, L = l => l.map(a => a.n ? `${a.n} <${a.a}>` : a.a).join(', ');
  const w = bodyFrame({ html: `<h2>${e(m.subj)}</h2>${m.from.length ? '' : '<!--'}<p><b>From:</b> ${e(L(m.from))}<br><b>To:</b> ${e(L(m.to))}<br><b>Date:</b> ${e(longDate(m.date))}</p><hr>${m.from.length ? '' : '-->'}${m.html}` }, m.imgOk, true);
  w.style.cssText = 'position:fixed;left:-9999px;width:800px'; document.body.append(w); const f = w.firstChild; f.addEventListener('load', () => setTimeout(() => { f.contentWindow.print(); setTimeout(() => w.remove(), 60000); }, 500));
}

// ---------- compose ----------
const EMAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;".]+$/;
function parseAddrs(s) {
  return (s.match(/(?:"[^"]*"|[^,;\n"])+/g) || []).map(x => x.trim()).filter(Boolean).flatMap(x => { const m = x.match(/^(.*?)<([^<>]+)>$/); if (m) return [{ n: m[1].trim().replace(/^"|"$/g, ''), a: m[2].trim() }]; return !EMAIL.test(x) && x.split(/\s+/).every(y => EMAIL.test(y)) ? x.split(/\s+/).map(a => ({ n: '', a })) : [{ n: '', a: x }]; });
}
function rcpts(m, all) {
  const me = m.from.some(mine), base = me ? m.to : m.replyTo.length ? m.replyTo : m.from, seen = new Set(), u = l => l.filter(a => { const k = a.a.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  if (!all) return { to: u(base), cc: [] };
  const to = u([...base, ...(me ? [] : m.to.filter(a => !mine(a)))]); return { to, cc: u(m.cc.filter(a => !mine(a))) };
}
const sig = k => { const x = S.set.sigs[S.set[k || 'sigNew']]; return x ? '<br><div class="xsig">-- <br>' + x.html + '</div>' : ''; };
const blank = () => { const c = [S.set.font && `font-family:${S.set.font}`, S.set.fontColor && `color:${S.set.fontColor}`].filter(Boolean).join(';'), z = S.set.fontSize; return `<div${c ? ` style="${c}"` : ''}>${z && z !== '3' ? `<font size="${z}"><br></font>` : '<br>'}</div>`; };
const pre = (p, s) => new RegExp('^\\s*' + p + ':', 'i').test(s) ? s : p[0].toUpperCase() + p.slice(1) + ': ' + s;
const refs = m => [...m.refs.filter(x => x !== m.mid), m.mid].filter(Boolean);
async function reply(m, all, dock) {
  try {
    const q = await api('quote', { f: m.f, u: m.u, img: m.imgOk }), a = m.from[0] || { n: '', a: '' }, line = h('div', null, `On ${longDate(m.date)}, ${a.n ? a.n + ' <' + a.a + '>' : a.a} wrote:`).outerHTML;
    compose({ ...rcpts(m, all), subject: pre('Re', m.subj), src: m, type: all ? 'rall' : 'reply', html: blank() + sig('sigReply'), quote: '<br>' + line + '<blockquote style="margin:0 0 0 .8ex;border-left:1px solid #ccc;padding-left:1ex">' + q.html + '</blockquote>', irt: m.mid, refs: refs(m), re: { f: m.f, u: m.u }, focus: 1, inline: !dock && !isPhone() && T ? T.id : '' });
  } catch (e) { fail(e); }
}
async function forward(m, keep) {
  try {
    const q = await api('quote', { f: m.f, u: m.u, attach: 1, img: m.imgOk }), L = l => l.map(a => a.n ? `${a.n} <${a.a}>` : a.a).join(', ');
    const hd = h('div', null, '---------- Forwarded message ----------', h('br'), 'From: ' + L(m.from), h('br'), 'Date: ' + longDate(m.date), h('br'), 'Subject: ' + m.subj, h('br'), 'To: ' + L(m.to)).outerHTML;
    compose({ subject: pre('Fwd', m.subj), src: m, type: 'fwd', html: (keep || blank() + sig('sigReply')) + '<br>' + hd + '<br>' + q.html, files: q.files, refs: refs(m), inline: !isPhone() && T ? T.id : '' });
  } catch (e) { fail(e); }
}
async function editDraft(f, u) {
  const w = wins.find(x => x.d.uid === u); if (w) { w.el.classList.remove('min'); return w.ed.focus(); }
  try { const q = await api('quote', { f, u, attach: 1, img: 1 }); compose({ to: q.to, cc: q.cc, bcc: q.bcc, subject: q.subj, html: q.html, files: q.files, uid: u, irt: q.irt, refs: q.refs, focus: 1 }); } catch (e) { fail(e); load(true); }
}
function field(label, list, onch) {
  const box = h('div.rc'), inp = h('input', { type: 'text', inputmode: 'email', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', 'aria-label': label }); let sug = [], si = 0, dd;
  const draw = () => { box.replaceChildren(...list.map((a, i) => h('span.tok', { cls: EMAIL.test(a.a) ? '' : 'bad', title: a.a, ondblclick: () => { list.splice(i, 1); inp.value = a.a; draw(); inp.focus(); } }, h('span', null, a.n || a.a), h('button', { 'aria-label': 'Remove ' + a.a, onclick: () => { list.splice(i, 1); draw(); onch(); } }, ic('x')))), inp); };
  const add = l => { l.forEach(a => { if (!list.some(b => b.a.toLowerCase() === a.a.toLowerCase())) list.push(a); }); inp.value = ''; hide(); draw(); onch(); };
  const hide = () => { dd && dd.remove(); dd = null; sug = []; }, commit = () => { if (inp.value.trim()) add(parseAddrs(inp.value)); };
  const show = () => {
    const q = inp.value.trim().toLowerCase(); hide(); if (!q) return;
    sug = S.contacts.filter(c => (c.n + ' ' + c.a).toLowerCase().includes(q) && !list.some(b => b.a === c.a)).sort((a, b) => b.c - a.c).slice(0, 6); si = 0; if (!sug.length) return;
    const r = inp.getBoundingClientRect(); dd = h('div.pop', { style: `left:${Math.min(r.left, innerWidth - 300)}px;top:${r.bottom + 2}px` }, sug.map((c, i) => h('button.it', { cls: i ? '' : 'on', onmousedown: e => { e.preventDefault(); add([c]); inp.focus(); } }, h('span', null, c.n || c.a, c.n && h('small', { style: 'display:block' }, c.a))))); document.body.append(dd);
  };
  inp.addEventListener('input', () => { /[,;]$/.test(inp.value) ? commit() : show(); });
  inp.addEventListener('keydown', e => {
    if (sug.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); si = (si + (e.key === 'ArrowDown' ? 1 : -1) + sug.length) % sug.length; [...dd.children].forEach((x, i) => x.classList.toggle('on', i === si)); }
    else if ((e.key === 'Enter' && !e.ctrlKey && !e.metaKey) || (e.key === 'Tab' && inp.value)) { if (inp.value) { e.preventDefault(); sug.length ? add([sug[si]]) : commit(); } else if (e.key === 'Enter') e.preventDefault(); }
    else if (e.key === 'Escape' && dd) { e.stopPropagation(); hide(); } else if (e.key === 'Backspace' && !inp.value && list.length) { list.pop(); draw(); inp.focus(); onch(); }
  });
  inp.addEventListener('paste', e => { const t = e.clipboardData.getData('text'); if (/[,;\n]/.test(t)) { e.preventDefault(); add(parseAddrs(t)); inp.focus(); } });
  inp.addEventListener('blur', () => { hide(); commit(); }); draw(); return { box, inp, commit, draw };
}
function compose(d = {}) {
  d = { to: [], cc: [], bcc: [], subject: '', html: blank() + sig(), files: [], refs: [], uid: 0, ...d }; d.files = d.files.map(f => ({ ...f }));
  if (isPhone()) wins.forEach(x => x.el.classList.add('min')); else if (!d.inline && wins.filter(x => !x.inline).length > 1) wins.forEach(x => x.inline || x.el.classList.add('min'));
  let dirty = false, touched = false, timer, chain = Promise.resolve(), closed = false, busy = 0;
  const w = { d, inline: d.inline }, el = w.el = h('section.win', { role: 'dialog', 'aria-label': 'Compose message' }), ttl = h('span', null, d.subject || 'New Message'), st = h('em');
  const ch = () => { dirty = touched = true; st.textContent = ''; clearTimeout(timer); timer = setTimeout(() => saveD(), 4000); };
  const to = field('To', d.to, ch), cc = field('Cc', d.cc, ch), bcc = field('Bcc', d.bcc, ch);
  const lc = h('div.fl', { hidden: !d.cc.length }, h('label', null, 'Cc'), cc.box), lb = h('div.fl', { hidden: !d.bcc.length }, h('label', null, 'Bcc'), bcc.box);
  const subj = h('input', { value: d.subject, placeholder: 'Subject', 'aria-label': 'Subject', maxlength: '900', oninput: () => { ttl.textContent = subj.value || 'New Message'; ch(); } });
  const ed = w.ed = h('div.ed', { contenteditable: 'true', role: 'textbox', 'aria-multiline': 'true', 'aria-label': 'Message', 'data-ph': 'Write your message', oninput: ch });
  ed.innerHTML = d.html; // sanitized by the server, and the page's CSP forbids inline script
  const showQ = () => { if (!d.quote) return; ed.insertAdjacentHTML('beforeend', d.quote); d.quote = ''; qb.hidden = true; }, qb = h('button.dots', { title: 'Show trimmed content', 'aria-label': 'Show trimmed content', hidden: !d.quote, onclick: () => { showQ(); ch(); } }, '\u2022\u2022\u2022');
  const ups = h('div.ups');
  const plainHtml = () => textHtml(ed.innerText), data = () => ({ to: d.to, cc: d.cc, bcc: d.bcc, subject: subj.value, html: (w.plain ? plainHtml() : ed.innerHTML) + (d.quote || ''), files: d.files.filter(f => f.id && !f.pct).map(f => f.id), irt: d.irt, refs: d.refs, re: d.re, uid: d.uid, receipt: w.receipt, important: w.important });
  const init = ed.innerHTML, empty = () => !touched || (!d.to.length && !d.cc.length && !d.bcc.length && !subj.value.trim() && !d.files.length && ed.innerHTML === init);
  const saveD = w.save = () => { clearTimeout(timer); return chain = chain.then(async () => { if (!dirty || closed || busy) return; dirty = false; st.textContent = 'Saving...'; try { d.uid = (await api('draft', data())).uid; st.textContent = 'Draft saved'; if (role() === 'drafts' && listOn()) load(true); } catch (e) { dirty = true; st.textContent = 'Not saved'; } }); };
  w.dirty = () => dirty || busy > 0;
  const sum = h('button.sum', { title: 'Edit recipients', onclick: () => { el.classList.add('exp'); to.inp.focus(); } }), drawSum = () => { const l = [...d.to, ...d.cc, ...d.bcc]; sum.textContent = l.length === 1 ? (l[0].n ? `${l[0].n} (${l[0].a})` : l[0].a) : l.map(nm).join(', ') || 'Recipients'; };
  const turn = async k => {
    if (k === d.type) return; if (k === 'fwd') { const keep = touched ? ed.innerHTML : ''; await discard(true); return forward(d.src, keep); } if (d.type === 'fwd') { await close(); return reply(d.src, k === 'rall'); }
    const x = rcpts(d.src, k === 'rall'); d.to.splice(0, 99, ...x.to); d.cc.splice(0, 99, ...x.cc); to.draw(); cc.draw(); lc.hidden = !d.cc.length; d.type = k; tb.firstChild.replaceWith(ic(k)); drawSum(); ch(); };
  const tb = h('button.tb', { title: 'Type of response', 'aria-label': 'Type of response', onclick: e => { const x = d.src && rcpts(d.src, true); pop(e.currentTarget, [it('reply', 'Reply', () => turn('reply')), x && x.to.length + x.cc.length > 1 && it('rall', 'Reply all', () => turn('rall')), it('fwd', 'Forward', () => turn('fwd')), h('hr'), it(null, 'Edit subject', () => { w.pop(); subj.focus(); subj.select(); }), it(null, 'Pop out reply', () => { w.pop(); ed.focus(); })]); } }, ic(d.type || 'reply'), ic('caret'));
  w.leave = async () => { if (w.sending) return; if (empty() && !d.uid) return remove(); w.pop(); el.classList.add('min'); };
  w.pop = () => { w.inline = ''; el.classList.remove('inl2', 'exp'); $('.wins').append(el); const b = $('.rb', tho); if (b) b.hidden = false; };
  const drawUps = () => ups.replaceChildren(...d.files.map(f => h('div.up', null, ic('clip'), h('span', null, f.name), h('small', null, bytes(f.size)), h('button.ib.sm', { 'aria-label': 'Remove ' + f.name, onclick: () => { f.gone = 1; d.files.splice(d.files.indexOf(f), 1); drawUps(); ch(); } }, ic('x')), f.pct && h('i', { style: `width:${f.pct}%` }))));
  async function upload(file, inline) {
    if (file.size > S.max * 1048576) { toast(`"${file.name}" is larger than ${S.max} MB`); return null; }
    const f = { name: file.name || 'image.png', size: file.size, pct: 1 }; if (!inline) { d.files.push(f); drawUps(); } busy++;
    try {
      const C = 1048576; let m = await api(`upload&name=${encodeURIComponent(f.name)}&type=${encodeURIComponent(file.type)}${inline ? '&inline=1' : ''}`, 0, file.slice(0, C).size ? file.slice(0, C) : new Blob(['']));
      for (let o = C; o < file.size && !f.gone; o += C) { f.pct = Math.round(o / file.size * 100); if (!inline) drawUps(); m = await api(`upload&id=${m.id}&at=${o}`, 0, file.slice(o, o + C)); }
      f.id = m.id; f.pct = 0; if (!inline) drawUps(); return f;
    } catch (e) { const i = d.files.indexOf(f); i >= 0 && d.files.splice(i, 1); drawUps(); fail(e); return null; } finally { busy--; ch(); }
  }
  const cmd = (c, v) => { ed.focus(); document.execCommand('styleWithCSS', false, true); document.execCommand(c, false, v); ch(); };
  const inlineImg = async f => { const r = await upload(f, true); if (r) cmd('insertHTML', `<img src="api.php?a=upfile&id=${r.id}" style="max-width:100%">`); };
  const pickF = (acc, fn) => { const i = h('input', { type: 'file', multiple: true, accept: acc }); i.onchange = () => [...i.files].forEach(fn); i.click(); };
  ed.addEventListener('paste', e => {
    const im = [...e.clipboardData.files].filter(f => f.type.startsWith('image/')); if (im.length) { e.preventDefault(); im.forEach(inlineImg); return; }
    const x = e.clipboardData.getData('text/html'); if (x) { e.preventDefault(); document.execCommand('insertHTML', false, tidy(x)); ch(); }
  });
  el.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); el.classList.add('over'); } }); el.addEventListener('dragleave', e => { if (!el.contains(e.relatedTarget)) el.classList.remove('over'); });
  el.addEventListener('drop', e => { el.classList.remove('over'); if (e.dataTransfer.files.length) { e.preventDefault(); [...e.dataTransfer.files].forEach(f => upload(f)); } });
  const remove = () => { closed = true; clearTimeout(timer); el.remove(); const b = $('.rb', tho); if (b && w.inline) b.hidden = false; wins = wins.filter(x => x !== w); };
  const close = async () => { [to, cc, bcc].forEach(x => x.commit()); if (busy) return toast('Please wait for the upload to finish'); if (empty() && !d.uid) return remove(); await saveD(); if (dirty) return toast('The draft could not be saved. Your text is still here.'); remove(); toast('Draft saved'); tick(); if (role() === 'drafts') load(true); };
  const discard = async quiet => { closed = true; remove(); await chain; if (d.uid) { try { await api('discard', { uid: d.uid }); } catch (e) {} if (role() === 'drafts') load(true); tick(); } if (quiet !== true) toast('Draft discarded'); };
  async function send(at, arch) {
    [to, cc, bcc].forEach(x => x.commit()); const bad = [...d.to, ...d.cc, ...d.bcc].find(a => !EMAIL.test(a.a));
    if (bad) return toast(`"${bad.a}" is not a valid address`); if (!d.to.length && !d.cc.length && !d.bcc.length) { to.inp.focus(); return toast('Add at least one recipient'); }
    if (busy) return toast('Please wait for the upload to finish');
    if (!w.okS && !subj.value.trim()) return dialog('Send without a subject?', h('p', null, 'This message has no subject.'), [['Cancel', () => {}, 'txt'], ['Send', () => { w.okS = 1; send(at, arch); }]]);
    const own = ed.cloneNode(true); own.querySelectorAll('blockquote').forEach(x => x.remove());
    if (!w.okA && !d.files.length && /\b(attached|attachment|attaching)\b/i.test(own.textContent.split('---------- Forwarded')[0])) return dialog('Forgot the attachment?', h('p', null, 'Your message mentions an attachment, but no file is attached.'), [['Go back', () => {}, 'txt'], ['Send anyway', () => { w.okA = 1; send(at, arch); }]]);
    el.hidden = true; closePop();
    const back = () => { w.sending = false; if (w.inline && (!T || T.id !== w.inline)) w.pop(); el.hidden = false; el.classList.remove('min'); ed.focus(); }, doIt = async () => {
      w.sending = 2; const t = toast(at ? 'Scheduling...' : 'Sending...', null, null, 120000);
      try { await chain; const r = await api('send', { ...data(), at }); S.contacts = r.contacts; t.remove(); const tr = T && T.id === d.inline0 ? T.row : null; remove(); if (arch && tr && ['inbox', ''].includes(folder(tr.f).role)) { await act('archive', [tr]); await tick(); return; } toast(r.warn || (at ? 'Scheduled for ' + longDate(at) : 'Message sent')); await tick(); if (['drafts', 'sent', 'scheduled'].includes(role()) || V.tf) V.tf ? (d.re && !at && T && reopen()) : load(true); } catch (e) { t.remove(); back(); fail(e); }
    };
    w.sending = 1; const wait = at ? 0 : S.set.undo; if (!wait) return doIt();
    dirty = true; saveD(); // a copy stays in Drafts until the message has really left
    const t = setTimeout(doIt, wait * 1e3); toast('Sending...', 'Undo', () => { clearTimeout(t); back(); toast('Sending cancelled'); }, wait * 1e3);
  }
  w.send = send;
  const F = (t, n, c, v) => h('button.ib', { title: n, 'aria-label': n, onmousedown: e => e.preventDefault(), onclick: () => cmd(c, v) }, P[t] ? ic(t) : t);
  const link = () => { const s = getSelection(), r = s.rangeCount && ed.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null; ask('Insert link', 'Web address', 'https://', 'Insert', v => { if (!/^(https?:\/\/|mailto:)\S+$/i.test(v)) { toast('Enter a full address that starts with https://'); return false; } setTimeout(() => { ed.focus(); if (r) { s.removeAllRanges(); s.addRange(r); } r && !r.collapsed ? cmd('createLink', v) : cmd('insertHTML', h('a', { href: v }, v).outerHTML); }); }); };
  const colorB = (t, l, c, v) => h('input', { type: 'color', value: v, title: l, 'aria-label': l, cls: t, onchange: e => cmd(c, e.target.value) });
  const pick = (l, c, opts) => h('select', { 'aria-label': l, title: l, onchange: e => { cmd(c, e.target.value); e.target.selectedIndex = 0; } }, h('option', { value: '' }, l), opts.map(([v, t]) => h('option', { value: v }, t)));
  const fmtBar = h('div.fmt', { role: 'toolbar', 'aria-label': 'Formatting' }, F('undo', 'Undo', 'undo'), F('redo', 'Redo', 'redo'), pick('Font', 'fontName', FONTS), pick('Size', 'fontSize', SIZES),
    F('B', 'Bold', 'bold'), F('I', 'Italic', 'italic'), F('U', 'Underline', 'underline'), F('S', 'Strikethrough', 'strikeThrough'), colorB('fc', 'Text colour', 'foreColor', '#202124'), colorB('hc', 'Highlight colour', 'hiliteColor', '#fff3a3'),
    F('sleft', 'Align left', 'justifyLeft'), F('center', 'Centre', 'justifyCenter'), F('sright', 'Align right', 'justifyRight'), F('ol', 'Numbered list', 'insertOrderedList'), F('ul', 'Bulleted list', 'insertUnorderedList'), F('outd', 'Less indent', 'outdent'), F('ind', 'More indent', 'indent'), F('quote', 'Quote', 'formatBlock', 'blockquote'), F('clear', 'Remove formatting', 'removeFormat'));
  fmtBar.hidden = !mem.get('fmt', false);
  let caret = null; const keep = () => { const g = getSelection(); if (g.rangeCount && ed.contains(g.anchorNode)) caret = g.getRangeAt(0).cloneRange(); }; ed.addEventListener('blur', keep); ed.addEventListener('keyup', keep); ed.addEventListener('mouseup', keep);
  const put = x => { ed.focus(); if (caret) { const g = getSelection(); g.removeAllRanges(); g.addRange(caret); } cmd('insertHTML', x); keep(); };
  const emoji = a => pop(a, h('div.emo', null, EMOJI.map(x => h('button', { onclick: () => put(x) }, x))), 'wide');
  const sigMenu = a => pop(a, [h('div.hd', null, 'Signature'), S.set.sigs.map(x => it('pen', x.name, () => { const o = $('.xsig', ed); if (o) { o.innerHTML = '-- <br>' + x.html; ch(); } else put('<br>-- <br>' + x.html); })), $('.xsig', ed) && it('x', 'No signature', () => { $('.xsig', ed).remove(); ch(); }), h('hr'), it('gear', 'Manage signatures', () => settings('Signatures'))]);
  const moreMenu = a => pop(a, [it('max', w.inline ? 'Pop out' : 'Full screen', () => w.inline ? w.pop() : el.classList.toggle('max')), it(w.plain ? 'check' : 'code', 'Plain text mode', () => { w.plain = !w.plain; showQ(); fmtBar.hidden = !!w.plain; if (w.plain) { ed.innerHTML = plainHtml(); ch(); } }), it('print', 'Print', () => printMsg({ subj: subj.value, from: [{ n: S.set.name, a: S.user }], to: d.to, date: Date.now() / 1e3, html: ed.innerHTML, imgOk: 1 })), h('hr'), it('tpl', 'Templates', () => tplMenu(a)), it('pen', 'Signature', () => sigMenu(a)), isPhone() && it('link', 'Insert link', link), h('hr'),
    it(w.receipt ? 'check' : 'mail', 'Request read receipt', () => { w.receipt = !w.receipt; }), it(w.important ? 'check' : 'imp', 'High priority', () => { w.important = !w.important; })]);
  const tplMenu = a => pop(a, [h('div.hd', null, 'Templates'), S.set.templates.map(t => it('tpl', t.name, () => { ed.focus(); getSelection().collapse(ed, 0); cmd('insertHTML', t.html); if (!subj.value && t.subject) subj.value = t.subject; })), h('hr'), it('plus', 'Save this message as a template', () => ask('Save template', 'Template name', subj.value, 'Save', async v => { if (!v) return false; await save({ templates: [...S.set.templates, { name: v, subject: subj.value, html: ed.innerHTML }] }); toast('Template saved'); }))]);
  el.append(h('div.rh', null, tb, sum, h('div.sp'), ib('pip', 'Pop out reply', () => { w.pop(); ed.focus(); }, 'sm')), h('div.wh', { onclick: () => w.inline || el.classList.toggle('min') }, ttl, st, ib('min', 'Minimise', e => { e.stopPropagation(); el.classList.toggle('min'); }, 'sm'), ib('max', 'Full screen', e => { e.stopPropagation(); el.classList.remove('min'); el.classList.toggle('max'); }, 'sm mx'), ib('x', 'Save and close', e => { e.stopPropagation(); close(); }, 'sm')),
    h('div.fl', null, h('label', null, 'To'), to.box, h('button.cc', { onclick: e => { lc.hidden = false; cc.inp.focus(); e.currentTarget.remove(); }, hidden: d.cc.length > 0 }, 'Cc'), h('button.cc', { onclick: e => { lb.hidden = false; bcc.inp.focus(); e.currentTarget.remove(); }, hidden: d.bcc.length > 0 }, 'Bcc')), lc, lb, h('div.fl.sj', null, subj), ed, qb, ups, fmtBar,
    h('div.wf', null, h('div.split', null, h('button.btn', { onclick: () => send(), title: 'Send (Ctrl+Enter)' }, 'Send'), h('button.btn', { 'aria-label': 'More send options', title: 'More send options', onclick: e => { const a = e.currentTarget; pop(a, [it('sched', 'Schedule send', () => timeMenu(a, 'Schedule send', t => send(t))), d.re && it('archive', 'Send and archive', () => send(0, true))]); } }, ic('caret')), S.set.sendArchive && d.re && h('button.btn', { onclick: () => send(0, true), title: 'Send and archive' }, ic('archive'))),
      ib('Aa', 'Formatting options', () => { fmtBar.hidden = !fmtBar.hidden; mem.set('fmt', !fmtBar.hidden); }), ib('clip', 'Attach files', () => pickF('', f => upload(f))), !isPhone() && ib('link', 'Insert link', link), ib('smile', 'Insert emoji', e => emoji(e.currentTarget)), ib('image', 'Insert photo', () => pickF('image/*', inlineImg)), !isPhone() && ib('pen', 'Insert signature', e => sigMenu(e.currentTarget)), ib('more', 'More options', e => moreMenu(e.currentTarget)), h('div.sp'), ib('trash', 'Discard draft', discard)));
  drawSum();
  el.addEventListener('keydown', e => { e.stopPropagation(); if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); send(); } else if (e.key === 'Escape') popEl ? closePop() : close(); else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); link(); } });
  d.inline0 = d.inline; drawUps(); wins.push(w); const slot = w.inline && $('.inl', tho); if (slot) { el.classList.add('inl2'); slot.append(el); $('.rb', tho).hidden = true; setTimeout(() => el.scrollIntoView({ block: 'end' })); } else { w.inline = ''; $('.wins').append(el); if (S.set.full && !isPhone()) el.classList.add('max'); }
  if (d.focus) { ed.focus(); getSelection().collapse(ed, 0); } else (d.to.length ? d.subject ? ed : subj : to.inp).focus(); return w;
}
const reopen = () => { const k = V; api('thread', { f: k.tf, u: k.tu }).then(r => { if (V === k && T) { r.msgs.forEach((m, i) => { m.exp = i === r.msgs.length - 1; }); T.msgs = r.msgs; drawThread(); } }).catch(() => {}); };
/** Keep basic formatting from pasted HTML. Parsed in an inert document, so nothing in it runs or loads. */
function tidy(x) {
  const d = new DOMParser().parseFromString(x, 'text/html'); d.querySelectorAll('script,style,meta,link,title,iframe,object,embed,form,input,button,svg,template').forEach(e => e.remove());
  d.body.querySelectorAll('*').forEach(e => { for (const a of [...e.attributes]) if (!['href', 'src', 'style', 'colspan', 'rowspan', 'width', 'height', 'alt'].includes(a.name) || (['href', 'src'].includes(a.name) && !/^(https?:|mailto:|data:image\/)/i.test(a.value.trim()))) e.removeAttribute(a.name); if (e.style.length) { const s = {}; ['color', 'font-weight', 'font-style', 'text-decoration', 'text-align'].forEach(p => { const v = e.style.getPropertyValue(p); if (v) s[p] = v; }); e.setAttribute('style', Object.entries(s).map(y => y.join(':')).join(';')); } });
  return d.body.innerHTML;
}
let stopAsk = false, sigAt = 0;
addEventListener('beforeunload', e => { if (!stopAsk && wins.some(w => w.sending || w.dirty())) { e.preventDefault(); e.returnValue = ''; } });

// ---------- advanced search ----------
function qForm(v = {}) {
  const I = (k, t) => h('input', { value: v[k] || '', autocomplete: 'off', type: t || 'text' }), f = { from: I('from'), to: I('to'), subject: I('subject'), has: I('has'), not: I('not'), larger: I('larger', 'number'), after: I('after', 'date'), before: I('before', 'date') }, att = h('input', { type: 'checkbox' }), un = h('input', { type: 'checkbox' });
  const L = (t, e) => h('label.f', null, h('span', null, t), e), q = x => /\s/.test(x) ? `"${x.replace(/"/g, '')}"` : x;
  return { f, L, att, un, get: () => { const p = []; for (const k of ['from', 'to', 'subject', 'after', 'before']) if (f[k].value.trim()) p.push(k + ':' + q(f[k].value.trim())); if (+f.larger.value > 0) p.push('larger:' + Math.ceil(+f.larger.value) + 'm'); if (f.has.value.trim()) p.push(f.has.value.trim()); if (f.not.value.trim()) p.push(...f.not.value.trim().split(/\s+/).map(x => '-' + x)); if (att.checked) p.push('has:attachment'); if (un.checked) p.push('is:unread'); return p.join(' '); } };
}
const ckl = (e, t) => h('label.f.ck2', { style: 'margin:0' }, e, t);
function advanced(anchor) {
  const o = $('.adv'); if (o) return o.remove();
  const F = qForm(), inn = h('select', null, h('option', { value: '' }, 'All mail'), h('option', { value: 'anywhere' }, 'Everything, with Spam and Trash'), S.folders.filter(x => x.sel).map(x => h('option', { value: x.name }, fname(x))));
  const run = () => { let q = F.get(); if (inn.value) q += ' in:' + (/\s/.test(inn.value) ? `"${inn.value}"` : inn.value); q = q.trim(); if (q) { box.remove(); topq.value = q; go('q', q); } };
  const box = h('div.adv', { onkeydown: e => { e.stopPropagation(); if (e.key === 'Enter' && e.target.tagName === 'INPUT') run(); if (e.key === 'Escape') box.remove(); } }, h('div.g2', null, F.L('From', F.f.from), F.L('To', F.f.to), F.L('Subject', F.f.subject), F.L('Has the words', F.f.has), F.L('Without the words', F.f.not), F.L('Search in', inn), F.L('After', F.f.after), F.L('Before', F.f.before), F.L('Larger than (MB)', F.f.larger)),
    h('div', { style: 'display:flex;gap:20px;flex-wrap:wrap;align-items:center' }, ckl(F.att, 'Has attachment'), ckl(F.un, 'Unread'), h('div.sp'), h('button.btn.txt', { onclick: () => { const q = F.get(); if (!q) return toast('Fill in at least one field'); box.remove(); filterDlg({ q }); } }, 'Create filter'), h('button.btn', { onclick: run }, 'Search')));
  anchor.append(box); F.f.from.focus(); setTimeout(() => document.addEventListener('mousedown', function z(e) { if (!anchor.contains(e.target)) { box.remove(); document.removeEventListener('mousedown', z); } }));
}
function suggest(box) {
  let dd; const hide = () => { dd && dd.remove(); dd = null; };
  const show = () => {
    hide(); if ($('.adv')) return; const v = topq.value.trim().toLowerCase(), rec = mem.get('q', []).filter(x => x.toLowerCase().includes(v)).slice(0, 5), ppl = v ? S.contacts.filter(c => (c.n + ' ' + c.a).toLowerCase().includes(v)).slice(0, 4) : [];
    const go1 = q => e => { e.preventDefault(); topq.value = q; topq.blur(); go('q', q); };
    dd = h('div.adv.sg', null, h('div.qch', null, [['has:attachment', 'Has attachment'], ['newer_than:7d', 'Last 7 days'], ['from:' + S.user, 'From me']].map(([q, t]) => h('button.chip', { onmousedown: go1((topq.value.trim() + ' ' + q).trim()) }, t))),
      rec.map(q => h('button.it', { onmousedown: go1(q) }, ic('clock'), h('span', null, q))), ppl.map(c => h('button.it', { onmousedown: go1('from:' + c.a) }, avatar(c), h('span', null, nm(c), h('small', null, ' ' + c.a)))), v && h('button.it', { onmousedown: go1(topq.value.trim()) }, ic('search'), h('span', null, 'All results for "' + topq.value.trim() + '"'))); box.append(dd);
  };
  topq.addEventListener('focus', show); topq.addEventListener('input', show); topq.addEventListener('blur', hide);
  topq.addEventListener('keydown', e => { const q = topq.value.trim(); if (e.key === 'Enter' && q) mem.set('q', [q, ...mem.get('q', []).filter(x => x !== q)].slice(0, 20)); });
}

// ---------- filters, subscriptions, events ----------
function filterDlg(v = {}) {
  const F = qForm(v), raw = h('input', { value: v.q || '' }), c = {}, ck = (k, t) => h('label.f.ck2', null, c[k] = h('input', { type: 'checkbox', checked: !!(v.edit && v.edit[k]) }), t), sel1 = (o, x) => h('select', null, o.map(([a, t]) => h('option', { value: a, selected: a === x }, t)));
  const lab = sel1([['', 'No label'], ...S.set.labels.map(l => [l.id, l.name])], v.edit && v.edit.label), cat = sel1([['', 'Leave as is'], ...Object.keys(CATS).filter(k => k !== 'primary').map(k => [k, CATS[k][1]])], v.edit && v.edit.cat), ap = h('input', { type: 'checkbox' });
  const err = h('div', { style: 'color:var(--red)', role: 'alert' });
  dialog(v.edit ? 'Edit filter' : 'Create filter', [v.q !== undefined ? h('label.f', null, h('span', null, 'Messages that match'), raw, h('small', null, 'Uses the same words as search, for example from:shop.com subject:invoice')) : h('div', null, h('div.g2', null, F.L('From', F.f.from), F.L('To', F.f.to), F.L('Subject', F.f.subject), F.L('Has the words', F.f.has), F.L('Without the words', F.f.not), F.L('Larger than (MB)', F.f.larger)), ckl(F.att, 'Has attachment')),
    h('h4', { style: 'margin:16px 0 10px' }, 'Do the following'), h('div.g2', null, ck('archive', 'Skip the inbox (archive)'), ck('read', 'Mark as read'), ck('star', 'Star it'), ck('imp', 'Mark as important'), ck('trash', 'Delete it')), h('div.g2', null, h('label.f', null, h('span', null, 'Apply label'), lab), h('label.f', null, h('span', null, 'Move to tab'), cat)), h('label.f.ck2', null, ap, 'Also apply to messages already in the inbox'),
    h('p', { style: 'color:var(--dim);font-size:12.5px' }, 'Filters run while X Mail is open, and catch up the next time you open it. For rules that always run, use Filters in cPanel.'), err],
    [['Cancel', () => {}, 'txt'], ['Save filter', async () => { try { const b = { q: v.q !== undefined ? raw.value : F.get(), label: lab.value, cat: cat.value, apply: ap.checked, at: v.at }; for (const k in c) b[k] = c[k].checked; S.set = (await api('filter', b)).set; } catch (e) { err.textContent = e.message; return false; } toast('Filter saved'); if (ap.checked) load(true); if (v.done) v.done(); }]]).querySelector('.dlg').classList.add('mid2');
}
async function subsDlg() {
  const box = h('div', null, h('div.sk'), h('div.sk')), o = dialog('Manage subscriptions', box, [], true);
  try { const l = (await api('subs')).subs; box.replaceChildren(h('p', { style: 'color:var(--dim)' }, 'Mailing lists found in your inbox.'), ...l.map(x => h('div.li', null, avatar(x, 1), h('div', null, h('b', null, nm(x)), h('small', null, x.a + ' · ' + (x.c === 1 ? '1 message' : x.c + ' messages'))), h('button.btn.txt', { onclick: () => { o.close(); go('q', 'from:' + x.a); } }, 'View'), x.unsub && h('button.btn.alt', { onclick: () => unsub(x.unsub) }, 'Unsubscribe'))), l.length ? '' : h('div.empty', null, ic('subs'), 'No subscriptions found')); } catch (e) { o.close(); fail(e); }
}
function eventDlg(r) {
  const t = h('input', { value: r.subj }), p = n => String(n).padStart(2, '0'), n = new Date(Date.now() + 864e5), w = h('input', { type: 'datetime-local', value: `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}T10:00` }), l = h('select', null, [[30, '30 minutes'], [60, '1 hour'], [120, '2 hours'], [480, 'All day (8 hours)']].map(([v, x]) => h('option', { value: String(v), selected: v === 60 }, x))), wh = h('input');
  dialog('Create event', [h('label.f', null, h('span', null, 'Title'), t), h('div.g2', null, h('label.f', null, h('span', null, 'Starts'), w), h('label.f', null, h('span', null, 'Length'), l)), h('label.f', null, h('span', null, 'Place'), wh), h('p', { style: 'color:var(--dim)' }, 'Downloads an event file that opens in any calendar app.')], [['Cancel', () => {}, 'txt'], ['Download event', () => {
    const d = new Date(w.value); if (isNaN(d)) { toast('Pick a date and time'); return false; } const z = x => x.toISOString().replace(/[-:]|\.\d+/g, ''), e = x => x.replace(/([\\,;])/g, '\\$1').replace(/\r?\n/g, '\\n');
    const u = URL.createObjectURL(new Blob([['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//X Mail//EN', 'BEGIN:VEVENT', 'UID:' + crypto.getRandomValues(new Uint32Array(4)).join('') + '@xmail', 'DTSTAMP:' + z(new Date()), 'DTSTART:' + z(d), 'DTEND:' + z(new Date(+d + l.value * 6e4)), 'SUMMARY:' + e(t.value || 'Event'), 'LOCATION:' + e(wh.value), 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n')], { type: 'text/calendar' })); download(u, 'event.ics'); setTimeout(() => URL.revokeObjectURL(u), 1e4);
  }]]);
}

// ---------- side panel: tasks and notes ----------
let padT; const savePad = () => { clearTimeout(padT); padT = setTimeout(() => api('pad', S.pad).catch(fail), 600); if (rail.dataset.o) openRail(rail.dataset.o, 1); };
function padView(kind) {
  const box = h('div.padv'), draw = () => {
    if (kind === 'tasks') { const add = h('input', { placeholder: 'Add a task', maxlength: '500', onkeydown: e => { if (e.key === 'Enter' && add.value.trim()) { S.pad.tasks.unshift({ t: add.value.trim(), due: '', done: false, link: '' }); savePad(); draw(); $('input', box).focus(); } } });
      const row = t => h('div.tk', { cls: t.done ? 'done' : '' }, h('input', { type: 'checkbox', checked: t.done, 'aria-label': 'Done', onchange: () => { t.done = !t.done; savePad(); draw(); } }), h('div', null, h('span', null, t.t), h('div', null, h('input', { type: 'date', value: t.due, 'aria-label': 'Due date', cls: t.due && !t.done && t.due < new Date().toISOString().slice(0, 10) ? 'late' : '', onchange: e => { t.due = e.target.value; savePad(); } }), t.link && h('button.btn.txt', { onclick: () => { document.querySelectorAll('.ov').forEach(o => o.close && o.close()); location.hash = t.link; } }, 'Open email'))), ib('x', 'Delete task', () => { S.pad.tasks.splice(S.pad.tasks.indexOf(t), 1); savePad(); draw(); }, 'sm'));
      const a = S.pad.tasks.filter(t => !t.done), b = S.pad.tasks.filter(t => t.done); box.replaceChildren(h('label.f', null, add), ...a.map(row), ...(b.length ? [h('h4', null, `Completed (${b.length})`), ...b.map(row)] : []), a.length + b.length ? '' : h('div.empty', { style: 'padding:30px 10px' }, ic('task'), 'No tasks yet')); }
    else box.replaceChildren(h('button.btn.alt', { onclick: () => { S.pad.notes.unshift({ t: '', b: '' }); savePad(); draw(); $('.nt input', box).focus(); } }, ic('plus'), 'New note'), ...S.pad.notes.map(n => h('div.nt', null, h('div', { style: 'display:flex' }, h('input', { value: n.t, placeholder: 'Title', maxlength: '200', oninput: e => { n.t = e.target.value; later(); } }), ib('trash', 'Delete note', () => { S.pad.notes.splice(S.pad.notes.indexOf(n), 1); savePad(); draw(); }, 'sm')), (() => { const a = h('textarea', { placeholder: 'Write a note', rows: '4', oninput: e => { n.b = e.target.value; later(); } }); a.value = n.b; return a; })())), S.pad.notes.length ? '' : h('div.empty', { style: 'padding:30px 10px' }, ic('note'), 'No notes yet'));
  }, later = () => { clearTimeout(padT); padT = setTimeout(() => api('pad', S.pad).catch(fail), 900); };
  box.addEventListener('keydown', e => e.stopPropagation()); draw(); return box;
}
const padDlg = k => dialog(k === 'tasks' ? 'Tasks' : 'Notes', padView(k), [], true);
function openRail(k, force) { rail.dataset.o = rail.dataset.o === k && !force ? '' : k; drawRail(); }
function drawRail() {
  const o = rail.dataset.o, hid = mem.get('norail', false), b = (i, t, k, c) => h('button.ib', { title: t, 'aria-label': t, cls: o === k ? 'on' : '', style: 'color:' + c, onclick: () => openRail(k) }, ic(i)), old = $('section', rail), top = old ? old.scrollTop : 0;
  const N = { tasks: 'Tasks', notes: 'Notes', qs: 'Quick settings' };
  rail.replaceChildren(...[o && h('section', null, h('header', null, h('span', null, N[o]), ib('x', 'Close', () => openRail(o))), o === 'qs' ? quickView() : padView(o)), h('div.ri', null, !hid && [b('note', 'Notes', 'notes', '#f9ab00'), b('task', 'Tasks', 'tasks', '#1a73e8'), h('button.ib', { title: 'Contacts', 'aria-label': 'Contacts', style: 'color:#1a73e8', onclick: () => settings('Contacts') }, ic('person')), h('hr')], h('div.sp'), ib(hid ? 'left' : 'right', hid ? 'Show side panel' : 'Hide side panel', () => { mem.set('norail', !hid); drawRail(); }))].filter(Boolean));
  rail.classList.toggle('hid', hid); const n = $('section', rail); if (n && old) n.scrollTop = top; setTimeout(() => document.querySelectorAll('.mb iframe').forEach(f => f._size && f._size()));
}
const FONTS = [['Arial', 'Sans serif'], ['Georgia', 'Serif'], ['Courier New', 'Fixed width'], ['Arial Narrow', 'Narrow'], ['Verdana', 'Verdana'], ['Tahoma', 'Tahoma'], ['Trebuchet MS', 'Trebuchet'], ['Times New Roman', 'Times'], ['Noto Nastaliq Urdu', 'Nastaliq']], SIZES = [['1', 'Small'], ['3', 'Normal'], ['5', 'Large'], ['6', 'Huge']];
const EMOJI = [...'😀😃😄😁😅😂🤣😊🙂😉😍🥰😘😋😎🤩🥳🤗🤔😐😴😢😭😤😡😱😳🥺😇🤝👍👎👌✌🤞👏🙏💪👋🙌🫶👀❤🧡💛💚💙💜🖤💔💯🔥✨🎉🎊🎁🎂🏆⭐🌟🌹🌸🌙☀⛅🌧⚡🌈☕🍕🍔🍎🚀✈🚗🏠💼📅📌📎📞📧📦💡🔔🔒🔑💰💳📈📉✅❌❗❓⏰🛒🇵🇰'].filter(x => !/[\u{1f1e6}-\u{1f1ff}]/u.test(x)).concat('🇵🇰');
const WALLS = [['', 'Default'], ['mint', 'Mint'], ['forest', 'Forest'], ['ocean', 'Ocean'], ['dusk', 'Dusk'], ['sand', 'Sand'], ['rose', 'Rose'], ['slate', 'Slate']];
function quickView() {
  const rad = (t, k, o) => h('div.qs', null, h('h5', null, t), o.map(([v, l, d]) => h('label', null, h('input', { type: 'radio', name: 'q' + k, checked: S.set[k] === v, onchange: async () => { try { await save({ [k]: v }); redraw(); if (k === 'inbox' || k === 'conv') { V.kind === 'cat' ? go('f', 'INBOX') : V.kind !== 'settings' && load(true); } drawRail(); } catch (e) { fail(e); } } }), h('span', null, l), d && h('i.th2', { cls: d }))));
  const cv = h('input', { type: 'checkbox', checked: S.set.conv, onchange: async () => { try { await save({ conv: cv.checked }); V.kind !== 'settings' && load(true); } catch (e) { fail(e); } } });
  return h('div', null, h('button.btn.alt.sa', { onclick: () => settings() }, 'See all settings'), rad('Density', 'density', [['default', 'Default', 'd1'], ['comfortable', 'Comfortable', 'd2'], ['compact', 'Compact', 'd3']]), rad('Colours', 'theme', [['auto', 'Same as device'], ['light', 'Light'], ['dark', 'Dark']]), h('div.qs', null, h('h5', null, 'Theme', h('button', { onclick: () => settings('Themes') }, 'View all')), wallPick(drawRail)),
    rad('Inbox type', 'inbox', [['default', 'Default', 'd3'], ['important', 'Important first', 's1'], ['unread', 'Unread first', 's2'], ['starred', 'Starred first', 's3'], ['priority', 'Priority Inbox', 's4']]), rad('Reading pane', 'pane', [['none', 'No split', 'd3'], ['right', 'Right of inbox', 'p1'], ['below', 'Below inbox', 'p2']]), h('div.qs', null, h('h5', null, 'Email threading'), h('label', null, cv, h('span', null, 'Conversation view'))));
}
const wallPick = cb => h('div.walls', null, WALLS.map(([k, t]) => h('button', { title: t, 'aria-label': t, 'data-w': k, cls: S.set.wall === k ? 'on' : '', onclick: async () => { try { await save({ wall: k }); cb && cb(); } catch (e) { fail(e); } } })));
async function pickPic(done) {
  const i = h('input', { type: 'file', accept: 'image/*' }); i.onchange = async () => {
    try { const f = i.files[0]; if (!f) return; const b = await createImageBitmap(f).catch(() => { throw new Error('This picture cannot be opened'); }), cut = (n, q) => { const c = h('canvas'), m = Math.min(b.width, b.height); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.imageSmoothingQuality = 'high'; x.drawImage(b, (b.width - m) / 2, (b.height - m) / 2, m, m, 0, 0, n, n); return c.toDataURL('image/jpeg', q).split(',')[1]; };
      S.pic = (await api('picture', { big: cut(192, .86), small: cut(64, .72) })).pic; toast('Picture saved'); meIcon(); done && done(); } catch (e) { fail(e); } }; i.click();
}
const meIcon = () => $('.top .me').replaceChildren(avatar({ n: S.set.name, a: S.user }));

// ---------- settings ----------
const PAGES = ['General', 'Labels', 'Inbox', 'Accounts', 'Filters and Blocked Addresses', 'Forwarding and POP/IMAP', 'Templates', 'Contacts', 'Shortcuts', 'Themes'];
const settings = (tab = 'General') => go('settings', tab === 'Signatures' ? 'General' : tab);
function drawSettings() {
  const tab = PAGES.includes(V.arg) ? V.arg : 'General', bd = h('div.bd');
  const put = async (o, m = 'Your preferences have been saved') => { try { await save(o); toast(m); redraw(); drawSide(); } catch (e) { fail(e); } };
  const row = (t, note, ...c) => h('div.sr', null, h('div', null, h('b', null, t + ':'), note && h('small', null, note)), h('div', null, c));
  const sel1 = (k, label, opts, after) => { const e = h('select', { 'aria-label': label, onchange: () => put({ [k]: opts[e.selectedIndex][0] }) }, opts.map(([v, t]) => h('option', { selected: S.set[k] === v }, t))); return h('label.in', null, label, ' ', e, after && ' ' + after); };
  const rad = (k, opts, pre2) => opts.map(([v, l, d]) => { const e = h('input', { type: 'radio', name: 's' + k, checked: S.set[k] === v, onchange: async () => { if (v && pre2 && !await pre2()) return draw(); put({ [k]: v }); } }); return h('label.ro', null, e, h('span', null, h('b', null, l), d && ' - ' + d)); });
  const chk = (on, l, fn, dis) => { const e = h('input', { type: 'checkbox', checked: on, disabled: !!dis, onchange: () => fn(e.checked) }); return h('label.ro', null, e, h('span', null, h('b', null, l))); };
  const txt = k => h('input.tx', { value: S.set[k], 'aria-label': k, onchange: e => put({ [k]: e.target.value }) });
  const sigPage = () => {
      const e = h('div.box.ed', { contenteditable: 'true', role: 'textbox', 'aria-label': 'Signature', 'data-ph': 'Your signature' }), n = h('input', { maxlength: '60' }); let i = Math.min(sigAt, S.set.sigs.length - 1); const show = () => { const x = S.set.sigs[i]; e.innerHTML = x ? x.html : ''; n.value = x ? x.name : 'My signature'; }; show();
      const opt = [[-1, 'No signature'], ...S.set.sigs.map((x, j) => [j, x.name])];
      return [S.set.sigs.map((x, j) => h('div.li', null, ic('pen'), h('div', null, h('b', null, x.name)), ib('edit', 'Edit', () => { sigAt = j; draw(); }), ib('trash', 'Remove', async () => { await put({ sigs: S.set.sigs.filter((_, y) => y !== j) }, 'Signature removed'); sigAt = 0; draw(); }))), S.set.sigs.length > 0 && i >= 0 && h('button.btn.txt', { onclick: () => { sigAt = -1; draw(); } }, 'New signature'),
        h('label.f', { style: 'margin-top:14px' }, h('span', null, i < 0 ? 'New signature name' : 'Name'), n), h('div.f', null, h('span', null, 'Signature'), e), h('div', { style: 'display:flex;gap:8px;margin-bottom:18px' }, h('button.btn', { onclick: async () => { const x = { name: n.value, html: e.innerHTML }, l = [...S.set.sigs]; i < 0 ? l.push(x) : l[i] = x; sigAt = i < 0 ? l.length - 1 : i; await put({ sigs: l }, 'Signature saved'); draw(); } }, 'Save signature'), h('button.btn.alt', { onclick: () => { const g = h('input', { type: 'file', accept: 'image/*' }); g.onchange = async () => { try { const b = await createImageBitmap(g.files[0]), c = h('canvas'), k = Math.min(1, 360 / b.width); c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); e.append(h('img', { src: c.toDataURL('image/png') })); } catch (y) { toast('This picture cannot be opened'); } }; g.click(); } }, ic('image'), 'Add picture')),
        S.set.sigs.length > 0 && h('div.g2', null, sel1('sigNew', 'For new messages', opt), sel1('sigReply', 'For replies and forwards', opt))]; };
  const pages = {
    General: () => [row('Maximum page size', '', sel1('page', 'Show', [[25, '25'], [50, '50'], [100, '100']], 'conversations per page')), row('Undo Send', '', sel1('undo', 'Send cancellation period:', [[0, '0'], [5, '5'], [10, '10'], [20, '20'], [30, '30']], 'seconds')), row('Default reply behavior', '', rad('replyAll', [[false, 'Reply'], [true, 'Reply all']])),
      row('Hover actions', '', rad('hover', [[true, 'Enable hover actions', 'Quickly gain access to archive, delete, mark as read, and snooze controls on hover.'], [false, 'Disable hover actions']])), row('Send and Archive', '', rad('sendArchive', [[true, 'Show "Send & Archive" button in reply'], [false, 'Hide "Send & Archive" button in reply']])),
      row('Default text style', '(Use the "Remove formatting" button on the toolbar to reset the default text style)', sel1('font', 'Font', [['', 'Sans Serif'], ...FONTS.slice(1)]), sel1('fontSize', 'Size', [['', 'Normal'], ...SIZES.filter(x => x[0] !== '3')]), h('label.in', null, 'Colour ', h('input', { type: 'color', value: S.set.fontColor || '#222222', onchange: e => put({ fontColor: e.target.value }) })), h('p', { style: `font-family:${S.set.font || 'inherit'};color:${S.set.fontColor || 'inherit'};margin:8px 0 0` }, 'This is what your body text will look like.')),
      row('Images', '', rad('images', [['always', 'Always display external images', 'Images in Spam stay hidden.'], ['ask', 'Ask before displaying external images']])), row('Conversation View', '(sets whether emails of the same topic are grouped together)', rad('conv', [[true, 'Conversation view on'], [false, 'Conversation view off']])),
      row('Auto-advance', '', rad('advance', [['list', 'Go back to the conversation list'], ['next', 'Go to the next conversation']], 0)), row('Desktop Notifications', '(shown while X Mail is open in a tab)', rad('notify', [[true, 'New mail notifications on'], [false, 'Mail notifications off']], async () => 'Notification' in window && (await Notification.requestPermission()) === 'granted' || (toast('Notifications are blocked in this browser'), false))),
      row('Keyboard shortcuts', '', rad('keys', [[true, 'Keyboard shortcuts on'], [false, 'Keyboard shortcuts off']]), h('button.lk', { onclick: () => settings('Shortcuts') }, 'See all shortcuts')), row('Button labels', '', rad('btnText', [[false, 'Icons'], [true, 'Text']])), row('My picture', '(sent along with your messages)', picBox(draw), rad('sendPic', [[true, 'Send my picture with my messages'], [false, 'Do not send my picture']])),
      row('Pictures of senders', '', rad('pics', [[true, 'Show', 'Uses Gravatar and company logos.'], [false, 'Hide']])), row('Create contacts for auto-complete', '', rad('autoContacts', [[true, 'When I send a message to a new person, add them to Contacts'], [false, "I'll add contacts myself"]])), row('Signature', '(appended at the end of all outgoing messages)', h('div', { style: 'max-width:620px' }, sigPage())), row('Snippets', '', rad('snippets', [[true, 'Show snippets', 'Show snippets of the message.'], [false, 'No snippets', 'Show subject only.']])),
      row('Compose window', '', rad('full', [[false, 'Normal size'], [true, 'Open new messages in full screen']])), row('Swipe on phones', '', rad('swipe', [[true, 'On', 'Right to archive, left to delete.'], [false, 'Off']])), row('Vacation responder', '(sends an automated reply to incoming messages)', h('button.lk', { onclick: webtools }, 'Set up in cPanel webmail tools'))],
    Inbox: () => [row('Inbox type', '', sel1('inbox', '', [['default', 'Default'], ['important', 'Important first'], ['unread', 'Unread first'], ['starred', 'Starred first'], ['priority', 'Priority Inbox']])), S.set.inbox === 'default' && row('Categories', 'Mail for a tab that is off appears in Primary.', chk(true, 'Primary', () => {}, 1), Object.keys(CATS).filter(k => k !== 'primary').map(k => chk(S.set.tabs.includes(k), CATS[k][1], on => put({ tabs: Object.keys(CATS).filter(x => x === k ? on : S.set.tabs.includes(x)) })))),
      row('Reading pane', 'On wide screens', rad('pane', [['none', 'No split'], ['right', 'Right of inbox'], ['below', 'Below inbox']])), row('Density', '', rad('density', [['default', 'Default'], ['comfortable', 'Comfortable'], ['compact', 'Compact']])), row('Importance markers', '', rad('markers', [[true, 'Show markers'], [false, 'No markers']]))],
    Accounts: () => [row('Send mail as', '', h('b', null, `${S.set.name || S.user} <${S.user}>`)), row('Your name', 'Shown to people who receive your messages.', txt('name')), S.main && row('Send as address', 'The main cPanel account has no address of its own.', txt('address')), row('Change account settings', '', h('button.lk', { onclick: webtools }, 'Change password and other settings in cPanel webmail tools')), S.quota && S.quota.max > 0 && row('Storage', '', `${bytes(S.quota.used * 1024)} of ${bytes(S.quota.max * 1024)} used`)],
    Themes: () => [row('Colours', '', rad('theme', [['auto', 'Same as device'], ['light', 'Light'], ['dark', 'Dark']])), row('Background', '', h('div', { style: 'max-width:460px' }, wallPick(draw)))],
    'Filters and Blocked Addresses': () => [h('button.btn.alt', { onclick: () => filterDlg({ done: draw }) }, ic('plus'), 'New filter'), S.set.filters.map((f, i) => h('div.li', null, ic('filter'), h('div', null, h('b', null, f.q), h('small', null, [f.archive && 'Skip inbox', f.read && 'Mark as read', f.star && 'Star', f.imp && 'Important', f.trash && 'Delete', f.label && 'Label: ' + (S.set.labels.find(l => l.id === f.label) || { name: 'removed' }).name, f.cat && 'Tab: ' + CATS[f.cat][1]].filter(Boolean).join(', '))), ib('edit', 'Edit', () => filterDlg({ q: f.q, edit: f, at: i, done: draw })), ib('trash', 'Delete filter', async () => { try { S.set = (await api('filter', { del: i })).set; draw(); } catch (e) { fail(e); } }))),
      h('h4', { style: 'margin:22px 0 6px' }, 'Blocked addresses'), S.set.blocked.length ? S.set.blocked.map(a => h('div.li', null, ic('block'), h('div', null, h('b', null, a)), h('button.btn.txt', { onclick: async () => { await put({ unblock: a }, 'Unblocked'); draw(); } }, 'Unblock'))) : h('p', { style: 'color:var(--dim)' }, 'No blocked addresses. New mail from a blocked address goes to Spam.')],
    Labels: () => [h('button.btn.alt', { onclick: () => editLabel(null, draw) }, ic('plus'), 'New label'), S.set.labels.map(l => h('div.li', null, h('i.dot', { style: `background:${l.color};width:16px;height:16px;border-radius:5px` }), h('div', null, h('b', null, l.name)), h('button.btn.txt', { onclick: async () => { await put({ labels: S.set.labels.map(x => x.id === l.id ? { ...x, hide: !x.hide } : x) }); draw(); } }, l.hide ? 'Show in menu' : 'Hide from menu'), ib('edit', 'Edit', () => editLabel(l, draw)), ib('trash', 'Remove', async () => { await put({ labels: S.set.labels.filter(x => x.id !== l.id) }, 'Label removed'); draw(); })))],
    Templates: () => [h('p', { style: 'color:var(--dim)' }, 'To add a template, write a message and choose Templates, then "Save this message as a template".'), S.set.templates.map((t, i) => h('div.li', null, ic('tpl'), h('div', null, h('b', null, t.name), h('small', null, t.subject)), ib('edit', 'Use', () => { compose({ subject: t.subject, html: t.html + sig() }); }), ib('trash', 'Remove', async () => { await put({ templates: S.set.templates.filter((_, j) => j !== i) }, 'Template removed'); draw(); })))],
    Contacts: () => { const list = h('div'), q = h('input', { placeholder: 'Search contacts', oninput: () => dl() }), dl = () => { const v = q.value.toLowerCase(), l = S.contacts.filter(c => (c.n + c.a).toLowerCase().includes(v)).sort((a, b) => nm(a).localeCompare(nm(b))); list.replaceChildren(...l.slice(0, 200).map(c => h('div.li', null, avatar(c), h('div', null, h('b', null, nm(c)), h('small', null, c.a + (c.p ? ' · ' + c.p : ''))), ib('mail', 'Write', () => { compose({ to: [{ n: c.n, a: c.a }] }); }), ib('edit', 'Edit', () => editC(c)), ib('trash', 'Remove', async () => { try { S.contacts = (await api('contact', { del: c.a })).contacts; dl(); } catch (e) { fail(e); } }))), l.length ? '' : h('p', { style: 'color:var(--dim)' }, 'No contacts. People you write to are added automatically.')); };
      const editC = c => { const n = h('input', { value: c.n || '' }), a = h('input', { type: 'email', value: c.a || '' }), p = h('input', { type: 'tel', value: c.p || '' }); dialog(c.a ? 'Edit contact' : 'New contact', [h('label.f', null, h('span', null, 'Name'), n), h('label.f', null, h('span', null, 'Email'), a), h('label.f', null, h('span', null, 'Phone'), p)], [['Cancel', () => {}, 'txt'], ['Save', async () => { S.contacts = (await api('contact', { old: c.a, n: n.value, a: a.value, p: p.value })).contacts; dl(); }]]); };
      dl(); return [h('div', { style: 'display:flex;gap:10px;margin-bottom:8px' }, h('label.f', { style: 'flex:1;margin:0' }, q), h('button.btn.alt', { onclick: () => editC({}) }, ic('plus'), 'Add')), list]; },
    Shortcuts: () => h('div.g2', null, KEYS.map(([k, t]) => h('div.li', null, h('div', null, t), h('kbd', null, k)))),
    'Forwarding and POP/IMAP': () => [h('p', null, 'Use this mailbox in any phone or computer mail app:'), [['Username', S.user], ['Password', 'Your mailbox password'], ['Incoming (IMAP)', location.hostname + ', port 993, SSL/TLS'], ['Incoming (POP3)', location.hostname + ', port 995, SSL/TLS'], ['Outgoing (SMTP)', location.hostname + ', port 465, SSL/TLS']].map(([k, v]) => h('div.li', null, h('div', null, k), h('b', { style: 'user-select:all;white-space:normal;text-align:right' }, v))), h('h4', { style: 'margin:22px 0 6px' }, 'Vacation responder, forwarding and password'), h('p', null, 'Auto-replies, forwarding, filters, spam settings and your password are managed by cPanel, so they work the same in every mail app.'), h('a.btn', { href: '../../webmail/jupiter/index.html?mailclient=none', style: 'text-decoration:none' }, ic('home'), 'Open cPanel webmail tools')]
  };
  const draw = () => { if (V.kind === 'settings') bd.replaceChildren(...[pages[tab]()].flat(3).filter(Boolean)); };
  lh.replaceChildren(h('div.sh', null, isPhone() && ib('back', 'Back', () => go('f', 'INBOX')), h('h2', null, 'Settings')), h('div.tabs', { role: 'tablist' }, PAGES.map(t => h('button', { role: 'tab', 'aria-selected': String(t === tab), cls: t === tab ? 'on' : '', onclick: () => settings(t) }, t))), h('div.scroll.page', null, bd)); draw();
}
const picBox = cb => h('div', { style: 'display:flex;align-items:center;gap:12px;margin-bottom:8px' }, h('span.bigav', null, avatar({ n: S.set.name, a: S.user })), h('button.lk', { onclick: () => pickPic(cb) }, S.pic ? 'Change picture' : 'Add picture'), S.pic && h('button.lk', { onclick: async () => { try { S.pic = (await api('picture', { del: 1 })).pic; meIcon(); cb(); } catch (e) { fail(e); } } }, 'Remove'));

// ---------- keyboard ----------
const KEYS = [['c', 'Compose'], ['/', 'Search'], ['j / k', 'Older / newer'], ['Enter', 'Open'], ['u', 'Back to list'], ['x', 'Select'], ['e', 'Archive'], ['#', 'Delete'], ['!', 'Report spam'], ['s', 'Star'], ['b', 'Snooze'], ['l', 'Labels'], ['v', 'Move to'], ['m', 'Mute'], ['+ / -', 'Important / not important'], ['z', 'Undo'], ['Shift+I', 'Mark as read'], ['Shift+U', 'Mark as unread'], ['r', 'Reply'], ['a', 'Reply all'], ['f', 'Forward'], ['Ctrl+Enter', 'Send'], ['g then i', 'Go to Inbox'], ['g then s', 'Go to Starred'], ['g then t', 'Go to Sent'], ['g then d', 'Go to Drafts'], ['?', 'Show shortcuts']];
let gAt = 0;
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (popEl) return closePop(); if (sel.size) { sel.clear(); return drawList(); } }
  if (!S.set || !S.set.keys || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable || $('.ov,.vw')) return;
  const k = e.key, l = picked().length ? picked() : rows[cur] ? [rows[cur]] : [], last = T && T.msgs && T.msgs.filter(m => !m.draft).at(-1), bar = $('.bar', T ? tho : lh);
  if (Date.now() - gAt < 1200) { gAt = 0; const to = { i: 'inbox', t: 'sent', d: 'drafts' }[k]; if (k === 's') { e.preventDefault(); return go('starred'); } if (to && byRole(to)) { e.preventDefault(); return go('f', byRole(to).id); } }
  const mv = d => { if (T) { const i = rows.indexOf(T.row) + d; if (rows[i]) { cur = i; openRow(rows[i]); } return; } cur = Math.max(0, Math.min(rows.length - 1, cur + d)); drawList(); const r = $('.row.cur'); r && r.scrollIntoView({ block: 'nearest' }); }, R = l[0] && folder(l[0].f).role;
  const m = { c: () => compose(), '/': () => topq.focus(), j: () => mv(1), k: () => mv(-1), ArrowDown: T ? null : () => mv(1), ArrowUp: T ? null : () => mv(-1), Enter: T || e.target.tagName === 'BUTTON' ? null : () => rows[cur] && openRow(rows[cur]), o: T ? null : () => rows[cur] && openRow(rows[cur]), u: T && backToList, x: T ? null : () => rows[cur] && toggle(rows[cur], cur), g: () => { gAt = Date.now(); },
    e: () => ['inbox', ''].includes(R) && act('archive', l), '#': () => R !== 'scheduled' && act(['trash', 'junk', 'drafts'].includes(R) ? 'forever' : 'trash', l), '!': () => ['inbox', '', 'archive'].includes(R) && act('spam', l), s: () => l.length && act('star', l, { on: !l[0].star }), b: () => l.length && ['inbox', '', 'archive'].includes(R) && snoozeMenu(bar, l), l: () => l.length && labelMenu(bar, l), v: () => l.length && moveMenu(bar, l), m: () => l.length && act('mute', l), '+': () => l.length && act('imp', l, { on: true }), '-': () => l.length && act('imp', l, { on: false }), z: () => { const b = $('.toast button'); if (b && b.textContent === 'Undo') b.click(); }, I: () => act('read', l), U: () => act('unread', l),
    r: last && (() => reply(last)), a: last && (() => reply(last, true)), f: last && (() => forward(last)), '?': () => settings('Shortcuts') }[k];
  if (m) { e.preventDefault(); m(); }
});

// ---------- new mail ----------
let lastTick = 0, ticking;
async function tick() {
  if (ticking || gone) return ticking; lastTick = Date.now();
  return ticking = (async () => {
    try {
      const r = await api('tick'), a = byRole('inbox') || {}; Object.assign(S, r); for (let i = 0, x = r; x.more && i < 4; i++) { x = await api('tick'); Object.assign(S, x); if (!x.more || i === 3) load(true); } const b = byRole('inbox') || {}; drawSide();
      if (b.unread > a.unread || b.total > a.total) { if (role() === 'inbox' && listOn()) load(true); else if (role() === 'inbox') listAt = 0; if (b.unread > a.unread && document.hidden && S.set.notify && 'Notification' in window && Notification.permission === 'granted') { const n = new Notification(S.brand, { body: b.unread - a.unread === 1 ? 'You have a new message' : `You have ${b.unread - a.unread} new messages`, icon: 'assets/icon-192.png', tag: 'xmail' }); n.onclick = () => { focus(); n.close(); }; } }
    } catch (e) {} ticking = null;
  })();
}
// One light request every 2 minutes, every 10 when hidden, with jitter so thousands of open tabs do not line up.
const jit = Math.random() * 3e4;
setInterval(() => { if (!gone && Date.now() - lastTick > (document.hidden ? 6e5 : 12e4) + jit) tick(); }, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.set && Date.now() - lastTick > 6e4) tick(); });

// ---------- start ----------
app = document.getElementById('app');
(async () => {
  try {
    S = { pics: {}, ...await api('boot') }; lastTick = Date.now(); theme(); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme); frame(); addEventListener('hashchange', route);
    matchMedia('(max-width:760px)').addEventListener('change', () => redraw()); matchMedia('(max-width:1000px)').addEventListener('change', () => redraw()); route(); if (S.more) tick();
  } catch (e) { app.replaceChildren(h('div.err', null, h('h2', null, 'X Mail could not open'), h('p', null, e.message), h('button.btn', { onclick: () => location.reload() }, 'Try again'), ' ', h('button.btn.alt', { onclick: () => { location.href = '../../webmail/jupiter/index.html?mailclient=none'; } }, 'Webmail home'))); }
})();
})();
