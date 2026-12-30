# Many substations, uploads, line losses and divisions – design

Status: **not yet approved as a whole.** The owner has settled the points marked (owner). Items marked **(my call)** were proposed by Claude and still need a yes.

## 1. Purpose
Any substation can use this portal for its energy audit. The admin creates it, its own staff upload old data and enter new readings, and losses are seen for substations, connecting lines and divisions.

**Must not happen**
- The present Karjat portal, its data or its Google Sheet are touched in any way. This is a separate portal (owner).
- A stored reading is overwritten without someone choosing it.
- A user sees a substation, page or report the admin has not allowed.
- A loss is shown as real when a reading behind it is missing.

**Not included:** Google Sheet sync for new substations (database and Excel only), and automatic meter reading.

## 2. Approach
A **new portal in its own folder**, started from a copy of the Karjat portal, which stays as it is and is looked after separately (owner). Extending the Karjat portal was chosen first and then replaced by this. A separate copy for each substation was rejected, because line losses and divisions need all substations together.

Karjat can be set up here later as one of the substations, for line losses and divisions. How its readings would get here is open (section 11).

## 3. Substation setup (admin)
Steps, saved as a draft until **Activate**. The same information can be filled in an Excel sheet and uploaded.

1. **Substation:** name, short name, division, daily reading time, first date of data.
2. **Voltage levels:** any of 765, 400, 220, 132, 110, 100, 66, 33, 22, 11 kV.
3. **Bus arrangement for each level:**
   - one and a half breaker
   - two main and one transfer
   - two main
   - one main and one transfer
   - single bus
   - double bus, double breaker
   - ring (mesh)

   Sectionaliser: yes or no **for each bus**. The arrangement suggests its tie, coupler, transfer and sectionaliser bays; the admin can add or remove any.
4. **Bays:** number for each level, then for each bay: number, name, short name for phones, type (line, ICT, PTR, tie, coupler, TBC, sectionaliser, reactor or capacitor, station transformer, spare), date commissioned.
   - **Count in losses:** on for lines, ICTs and PTRs; off for tie, coupler, TBC and sectionaliser.
   - **Show average load:** can be on for any bay with a meter.
5. **ICTs and PTRs, asked separately:** number of each, MVA, voltages, HV bay, LV bay, and tertiary bay if loaded. Their bays are added to the right bus.
6. **Meters:** for each metered bay, unit (kWh or MWh), multiplying factor, number of digits, import and export direction. Meter changes are kept with the date, last old reading and first new reading.
7. **Parallel equipment:** lines, ICTs or PTRs that run in parallel, to compare their readings.
8. **Station supply:** import and export meters, and whether that energy is already measured by another bay.
9. **Limits:** loss % for the substation, each bus and each transformer; line ampere ratings.
10. **Review:** diagram, list of what is counted where, and what is missing.

A later change to the layout takes effect from a date, so older months keep their own layout **(my call)**.

## 4. Calculations
- **MWh** = (reading difference × multiplying factor), ÷ 1000 when the meter is in kWh. A register that passes its last digit is handled from the number of digits.
- **Substation loss** = import − export over all counted bays except transformers.
- **Bus loss, each level** = import − export over the counted bays of that level and the transformer bays on it.
- **ICT or PTR loss** = energy in − energy out over HV, LV and tertiary.
- **Bus arrangement does not change these formulas.** It decides which bays exist, the diagram and the checks.
- **Station supply** is shown on its own, and is not counted twice where another bay already measures it.
- A total is shown only when every counted meter has a reading; otherwise it names the missing one.

### Bay on TBC
Each bay has a usual setting, and it can be changed for one day:

| Setting | Counted | TBC meter used for |
|---|---|---|
| Own meter also measures | Own meter only | Check against the own meter |
| Own CT bypassed | Own meter + TBC meter for that day | The energy during the transfer |

- When the CT is bypassed the own meter stands still during the transfer, so adding both gives the whole day once.
- If the own meter moves by nearly the same amount as the TBC meter, the portal asks which setting is right. If the own meter stands still and TBC moves, it suggests "bypassed".
- If two bays used TBC on one day, or TBC also works as bus coupler, TBC readings at the start and end of the transfer are asked for **(my call)**.

### Checks
The present checks are kept: reading below the last one, sudden jump, parallel equipment, transformer HV against LV, and bus balance. They use the stored layout instead of Karjat's fixed list. MW and MVAr are taken as one value, the MVA, with 5 %.

## 5. Download and Upload page
The Downloads page is renamed **Download and Upload**, with two sections. Downloads stay as they are.

**Upload**
1. Choose the substation, period, and **meter readings** or **daily MWh**.
2. Download the empty Excel. It has one row for each date, an import and export column for each metered bay, a help sheet, and a hidden mark of the substation and layout.
3. Fill it and upload it. A preview shows new dates, the same as stored, different from stored, and errors with the cell address.
4. Different values are listed old and new. **Nothing is ticked at first.** Errors are never saved.
5. Save. Each upload is kept in a list with the user and time, and can be undone if nothing was changed after it **(my call)**.

- Columns are matched by bay and meter code, so moving a column does no harm.
- A sheet of another substation is refused.
- Blank cells mean "not entered" and never erase a stored value.
- If a date has both readings and daily MWh, readings are used **(my call)**.
- Other sheets by the same method: past maximum loading, interruptions, far-end line readings, and new substation setup.

## 6. Connecting lines (separate page)
- The admin creates a line with its name, voltage, length (optional), responsible division, and its ends. An end is a bay in the portal, or a named substation outside it.
- **T-off lines** have three or more ends.
- **Line loss** = energy sent into the line at all ends − energy taken from it at all ends. It stays right when the flow reverses. Loss % is on the energy sent in.
- Shown: MUs at each end, loss in MU and %, day and month trends, parallel circuits side by side.
- **Missing end:** no loss is shown, and the page names the end.
- **Different reading times:** marked approximate.
- **Small loss:** where it is within the meters' own error, it is not called abnormal.

**Far-end readings typed by the available substation:** optional, as import and export readings with multiplying factor or as MWh, by day or by month, for past and present months. A monthly value gives a monthly loss only; days are not guessed.

**When the other substation's own data arrives:** both are shown with the loss each gives, and the one that fits better is marked. The typed value stays in use until the user accepts the new one. The old value is kept in the history.

**Who sees it:** each substation sees only that line's MUs from the far end, nothing else. The loss counts under the responsible division. If that division or substation is not in the portal, the loss is shown to the available substation with the responsible division's name.

## 7. Divisions
- The admin creates divisions, places substations in them and appoints a division in-charge.
- The division page has total loss, substations and lines ranked by loss, connecting lines to other divisions, and substations with readings pending.
- The admin can also allow selected other divisions or substations.
- A division in-charge views only, and can send a correction request to the substation **(my call)**.

## 8. Users and access
| User | Can do |
|---|---|
| Admin | Everything: substations, divisions, lines, users, permissions, approvals |
| Division in-charge | View own division, and others if allowed |
| Substation editor (one) | Enter, upload and correct own substation's data |
| Substation viewer (one) | View what is allowed |

- **Sign-up:** a person registers with name, password, secret code, substation and role. The admin approves before it works. A place already filled is refused. Existing EPM users keep their login.
- **Who entered it:** the editor login may be shared by a shift, so the operator's name is asked on saving and remembered on that device **(my call)**.
- **Pages, reports and downloads:** the admin switches each on or off for a substation, division or single user.
- **The database checks every request** for user, substation and permission. Hiding a page is not the protection.
- **Forgotten password:** the secret code allows a new password. Five wrong tries lock it for 15 minutes. If the code is forgotten, the admin resets the password and the user sets a new code at next sign-in.
- **Admin passwords** cannot be reset with a secret code, only by another admin **(my call)**.
- **One user list, shared with EPM (owner).** The admin ticks which portals each user may open, for example EPM, Karjat energy audit and this portal.
  - A person who registers here gets only this portal ticked **(my call)**.
  - Changing a password changes it for every portal.
  - **EPM and the Karjat portal must check the tick when someone signs in.** Today both let in any approved user, so until they are changed the tick protects only this portal. Changing them needs the owner's go-ahead.

## 9. How it is built
- **Layout:** the fixed list in `assets/js/channels.js` becomes a stored layout for each substation. The engine, entry, reports, diagram and downloads read from it.
- **Database:** the same Supabase project as EPM, because the user list is shared, but in a **new schema of its own**. Nothing is written to the Karjat schema `kea`.
- **Access:** tables closed to the browser. Every read and save goes through a function that checks the session, the portal tick, the substation and the permission.
- **Google Sheet code** (Apps Script calls, sheet approvals, sync) is removed from this copy.
- **Reports:** the present format, with columns made from each substation's layout.
- **Diagram:** drawn from the layout.
- **Browser storage:** all names start with `ssa.`, because this portal and the Karjat one share the address `merastoragedata.github.io`.

## 10. Order of work
1. **Stored layout** in place of the fixed Karjat list, on made-up data. The Karjat layout is kept as a test layout.
2. **Database, sign-in and access:** schema, shared users, portal ticks, permissions, secret code.
3. **New substation setup,** entry, losses, TBC settings and reports.
4. **Download and Upload.**
5. **Connecting lines,** far-end readings and T-off.
6. **Divisions.**

Access comes before real data, so no substation's readings are stored before they are protected.

**Tests at every step:** with the Karjat test layout, all losses, checks and reports must equal those of the Karjat portal on the same made-up readings. Also tested: a 220/132/33 kV substation with PTRs and TBC, a 400 kV one and a half breaker one, and a small single-bus one with a T-off line.

## 11. Still to be answered by the owner
1. Approval of this design, with the **(my call)** items.
2. May EPM and the Karjat portal be changed to check the portal tick? Which repo holds EPM?
3. Is the editor login shared by the shift? The design assumes yes and asks the operator's name on saving.
4. Should Karjat also appear here? If so: read its data from the Karjat database (view only), or upload it by Excel?
5. The first new substation, with the details of section 3.
6. For Karjat, if included: sectionalisers, multiplying factors, the usual TBC setting of each feeder, and the division responsible for each line. From its bay list, 400 kV looks like one and a half breaker and 220 kV two main and one transfer; this is not confirmed.
