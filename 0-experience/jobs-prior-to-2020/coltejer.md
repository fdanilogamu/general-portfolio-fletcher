---
layout: coltejer
title: "Working at Coltejer"
description: "Fletcher Galeano’s 2014 engineering field notebook on textile finishing, the work a stopwatch misses and a repair traced upstream to Rionegro."
permalink: /0-experience/jobs-prior-to-2020/coltejer.html
---

<header class="cover">
  <div class="cover-head">
    <div>
      <p class="kicker"><span class="index-mark"></span>Field notebook <span class="slash">/</span> 2014</p>
      <h1 id="coltejer">Coltejer</h1>
    </div>
    <p class="question">How many people does it take to keep a machine running?</p>
  </div>
  <div class="byline">
    <span id="roles">Engineering intern</span>
    <span id="industry">Textile manufacturing</span>
    <span id="type-of-work">On-site · Finishing plant</span>
  </div>
  <figure class="plate">
    <a class="drawing" href="{{ '/images/coltejer/kusters.svg' | relative_url }}" aria-label="Enlarge the Tren Kusters schematic" aria-describedby="process">
      <img src="{{ '/images/coltejer/kusters.svg' | relative_url }}" width="1200" height="318" alt="The cloth enters at the left, passes through scouring, washing, an elevated bleaching stage and more washing, then dries over cylinders and winds onto a roll at the right.">
      <span class="zoom" aria-hidden="true"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 3h5v5M8 17H3v-5M17 3l-6 6M3 17l6-6"/></svg></span>
    </a>
    <figcaption><b>Fig. 01</b> <span>Tren Kusters · Bleaching range, schematic</span><span class="ref">Report pp. 5–10</span><span hidden id="process">Cloth feeds in from the left, passes through scouring, washing, an elevated bleaching stage and more washing, then dries and winds onto a roll at the right.</span></figcaption>
  </figure>
</header>

<nav class="contents" aria-label="Notebook contents" id="projects">
  <a href="#whitening-machine-project"><span>01</span>What the stopwatch missed</a>
  <a href="#upstream"><span>02</span>Follow the problem upstream</a>
  <a href="#mercerizer-project"><span>03</span>Mercerizer</a>
  <a href="#forklift-project"><span>04</span>Forklifts</a>
  <a href="#growth">Reflections <span aria-hidden="true">↓</span></a>
</nav>

<article>
  <section class="entry" id="whitening-machine-project" aria-labelledby="stopwatch">
    <div class="margin">
      <p class="number">01</p>
      <p class="kicker">Whitening<br> machine project</p>
      <p class="ref">Tren Kusters</p>
    </div>
    <div class="body">
      <h2 id="stopwatch">What the stopwatch missed</h2>
      <p class="lead">I could finish timing a task long before the operator could look away.</p>
      <p>In 2014, I spent my engineering internship at Coltejer studying the work at two textile finishing machines. The bleaching area had gone more than twenty years without a fresh calculation of how many operators it needed. I started by shadowing the people doing the work.</p>
      <p>At the entrance to the Kusters, an assistant kept spare fabric folded in a trough called the <i lang="es">Jota</i>. The line fed on that reserve while the assistant changed rolls and sewed the next length of cloth onto the last. At the other end, an operator checked the fabric, watched the controls and made inspection rounds.</p>
      <p class="ref">Report pp. 2–3, 10–14, 23–24</p>
      <figure class="study" data-study>
        <figcaption><b>Fig. 02</b><span>One modeled Kusters cycle</span><span class="ref">Report pp. 30, 33–34</span></figcaption>
        <fieldset class="choices" hidden>
          <legend>Compare two views of the same work</legend>
          <label><input type="radio" name="lens" value="timed" checked aria-controls="timed">Timed tasks</label>
          <label><input type="radio" name="lens" value="floor" aria-controls="floor">Add floor notes</label>
        </fieldset>
        <div class="chart">
          <div class="measure"><span>Entrance assistant</span><strong>19%</strong><div class="bar"><i style="width:19%"></i></div></div>
          <div class="measure"><span>Exit operator</span><strong>47%</strong><div class="bar"><i style="width:47%"></i></div></div>
          <div class="key"><span>Recorded tasks</span><span>No task timed</span></div>
        </div>
        <div aria-live="polite">
          <div id="timed" class="lens" data-panel>
            <h3>What does the blank space mean?</h3>
            <p>The blue bars show the share of the cycle assigned to productive tasks in the report’s human–machine diagram. I could time a roll change or a walk around the machine. How would I time being ready?</p>
          </div>
          <div id="floor" class="lens" data-panel>
            <h3>There’s work in the gaps.</h3>
            <div class="watch">
              <svg viewBox="0 0 44 28" width="44" height="28" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M1 14Q22-11 43 14Q22 39 1 14Z"/><circle cx="22" cy="14" r="9"/><circle cx="22" cy="14" r="4" fill="currentColor"/></svg>
              <span>One minute’s walk</span>
              <svg viewBox="0 0 44 28" width="44" height="28" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M1 14Q22-11 43 14Q22 39 1 14Z"/><circle cx="22" cy="14" r="9"/><circle cx="22" cy="14" r="4" fill="currentColor"/></svg>
            </div>
            <p class="ref">Entrance to exit · Schematic</p>
            <dl class="notes">
              <div><dt>Watching</dt><dd>Both operators watched for trouble even between tasks. The cloth could tangle or run off course.</dd></div>
              <div><dt>Distance</dt><dd>Even at a brisk pace, someone at the entrance couldn’t get to the exit immediately.</dd></div>
              <div><dt>Readiness</dt><dd>On short batches, both ends could need a roll change at once.</dd></div>
            </dl>
            <p class="aside">The bars stay put. The report describes these demands without assigning a duration to vigilance or readiness.</p>
          </div>
        </div>
      </figure>
      <p>That combination led me to make the case for two people under the conditions I observed. When the fabric tangled, a rushed recovery also exposed people to heat and chemical vapors. A staffing calculation had to account for what could happen between the tasks.</p>
      <p class="ref">Report pp. 26, 30</p>
    </div>
  </section>

  <section class="entry" id="upstream" aria-labelledby="joins">
    <div class="margin">
      <p class="number">02</p>
      <p class="kicker">Whitening<br> machine project</p>
      <p class="ref">Kusters / Rionegro</p>
    </div>
    <div class="body">
      <h2 id="joins">Follow the problem upstream</h2>
      <p class="lead">Why was the entrance assistant spending so much time sewing fabric that had already been sewn?</p>
      <p>Correcting joins accounted for most of the assistant’s recorded work. If I’d stopped there, all that sewing would have looked like a normal part of running a bleaching machine. I wanted to know where the rolls came from.</p>
      <figure class="study route" data-study>
        <figcaption><b>Fig. 03</b><span>Tracing a fabric join</span><span class="ref">Report pp. 10–11, 26, 30–31</span></figcaption>
        <fieldset class="choices" hidden>
          <legend>Trace the investigation</legend>
          <label><input type="radio" name="trace" value="inspect" checked aria-controls="inspect">1. Inspect</label>
          <label><input type="radio" name="trace" value="rionegro" aria-controls="rionegro">2. Trace back</label>
          <label><input type="radio" name="trace" value="follow" aria-controls="follow">3. Recheck</label>
        </fieldset>
        <div aria-live="polite">
          <section id="inspect" class="trace" data-panel>
            <div>
              <p class="kicker">At the Kusters</p>
              <h3>Would this join hold?</h3>
              <p>The assistant checked for frayed ends, knots and misaligned edges. A bad join meant tearing the fabric at the seam and sewing it again before it entered the machine.</p>
            </div>
            <div class="swatch">
              <img src="{{ '/images/coltejer/joins.svg' | relative_url }}" width="360" height="180" alt="Two overlocked seams. Red circles mark loose threads at one end and a bulky knot in the stitching.">
              <p class="ref">Join defects · Schematic after p. 11</p>
            </div>
          </section>
          <section id="rionegro" class="trace" data-panel>
            <div>
              <p class="kicker">At Rionegro</p>
              <h3>Where was the extra work coming from?</h3>
              <p>I traced repeated corrections to incoming rolls from Rionegro. The team there changed the joining method and adjusted the overlock sewing machines to meet the specifications.</p>
            </div>
            <div class="swatch">
              <svg viewBox="0 0 320 160" class="path" role="img" aria-label="Fabric traveled from Rionegro to the Kusters. The investigation followed that route in reverse.">
                <g stroke="currentColor" stroke-width="1.6" fill="none">
                  <path d="M30 102V50h12v24l17-12v12l17-12v12l17-12v40zM24 103h76M35 84h8v8h-8zm14 0h8v8h-8zm14 0h8v8h-8zm14 0h8v8h-8z"/>
                  <circle cx="258" cy="80" r="22"/><circle cx="258" cy="80" r="17"/><circle cx="258" cy="80" r="12"/><circle cx="258" cy="80" r="5"/>
                  <path d="M244 63l28-19 24 58h-25m-41 1h70M106 65h108l-7-6m7 6-7 6"/>
                  <path stroke="var(--red)" d="M214 94H106l7 6m-7-6 7-6"/>
                </g>
                <g fill="currentColor" text-anchor="middle" font-family="Consolas, monospace" font-size="13">
                  <text x="61" y="127">Rionegro</text><text x="263" y="127">Kusters</text>
                  <text x="160" y="53">Fabric</text><text x="160" y="115" fill="var(--red)">Inquiry</text>
                </g>
              </svg>
              <p class="ref">Direction of inquiry · Schematic</p>
            </div>
          </section>
          <section id="follow" class="trace" data-panel>
            <div>
              <p class="kicker">August follow-up</p>
              <h3>What arrived next?</h3>
              <p>Improvement was reported on August 13. The August 22–27 follow-up includes before and after records. Even the highest correction rate in the later batches was below the lowest in the earlier ones.</p>
            </div>
            <div class="sample">
              <h4>Mean share of joins corrected per batch</h4>
              <div class="measure"><span>4 earlier batches</span><strong>73%</strong><div class="bar"><i style="width:73%"></i></div></div>
              <div class="measure"><span>8 follow-up batches</span><strong>16%</strong><div class="bar"><i style="width:16%"></i></div></div>
            </div>
            <div class="scope">
              <p><strong>How to read these figures.</strong> These are rounded, equally weighted batch averages from four observed batches and eight follow-up batches. Counting individual joins instead gives 23 of 31 corrected before and 10 of 57 after.</p>
              <p>The earlier batches shared one fabric base and spanned two shifts. The later ones covered three bases on one shift. This small comparison can’t establish causation, a factory-wide defect rate or savings in fabric or money.</p>
            </div>
          </section>
        </div>
      </figure>
      <p>Another surprise came from a few drops of water. Operators used them to check how quickly the cloth absorbed moisture. The test had no standard method and the times varied. We worked out a common method with the area lead and the operators. That method and a schedule for thorough cleaning went into the written instructions.</p>
      <p class="ref">Report pp. 13, 30–31</p>
      <h3 class="subhead">What could we do with the time?</h3>
      <p>Assuming the improvement in joins held, I modeled shifting the front and rear inspection rounds from the exit operator to the entrance assistant. Keeping both people and moving those two rounds would bring their shares of timed work from the 19% and 47% in Fig. 02 to about a third of the cycle each.</p>
      <p>I also considered sharing a relief operator between the machines. That idea was tentative. I hadn’t measured the work at the mercerizer yet.</p>
      <p class="ref">Staffing proposals · Report pp. 31–34</p>
      <p><strong>Later, while studying the mercerizer,</strong> I saw that the changes in working methods had held. Teams across the bleaching area were also keeping better records of stoppages. My report includes no longer-term count of joins.</p>
      <p class="ref">Follow-up · Report p. 35</p>
    </div>
  </section>

  <section class="entry" id="mercerizer-project" aria-labelledby="goller">
    <div class="margin">
      <p class="number">03</p>
      <p class="kicker">Mercerizer<br> project</p>
      <p class="ref">Goller</p>
    </div>
    <div class="body">
      <h2 id="goller">What changes with the cloth?</h2>
      <p class="lead">On the Goller mercerizer, even a roll change depended on what was coming off the roll.</p>
      <p>The Kusters cleaned and bleached the cloth. The Goller treated the cotton fibers so they would take up dye more evenly. I studied the entrance and exit jobs again, including the trips people made to collect samples, inspect the edges and help each other move heavy roll carts.</p>
      <p>With ordinary non-stretch fabric, the entrance operator could build up a reserve of cloth in the Jota and change rolls while the machine ran. With Lycra and Córcega, the operator stopped the machine for the change.</p>
      <p class="ref">Report pp. 4, 15–22, 27</p>
      <details class="evidence" open>
        <summary>Could one permanent operator cover the Goller?</summary>
        <p class="aside">Staffing calculation and proposed conditions</p>
        <p>Adding the two modeled workloads gave 67% for cotton or cotton blends and 83% for Lycra. The production mix put the weighted average at 68%. The entrance operator already visited the exit regularly. Operators also reported steadier running after motor changes.</p>
        <p>That made a single permanent assignment worth considering. It depended on regular patrols and another person being available for overlapping roll changes, short runs and breaks.</p>
        <p class="aside">The report presents alternatives. It leaves the final staffing decision open.</p>
        <p class="ref">Report pp. 36–39</p>
      </details>
    </div>
  </section>

  <section class="entry" id="forklift-project" aria-labelledby="forklifts">
    <div class="margin">
      <p class="number">04</p>
      <p class="kicker">Forklift project</p>
      <p class="ref">Personal account</p>
    </div>
    <div class="body">
      <h2 id="forklifts">Where did the forklifts go?</h2>
      <p>I got to know the rest of the plant, too. One project I carried from start to finish involved following forklift routes and looking at fuel use and production times. I remember the forklifts being reassigned and their operators receiving new training.</p>
      <p class="aside">The practice report mentions a separate forklift utilization study on p. 42. The scope, my role and the outcome here come from my later account of the internship. The report contains no route records or results for that investigation.</p>
    </div>
  </section>

  <section class="entry reflection" id="growth" aria-labelledby="how-did-this-role-help-me-grow-as-a-professional">
    <div class="margin">
      <p class="kicker">Field notes</p>
      <p class="ref">Reflections</p>
    </div>
    <div class="body">
      <h2 id="how-did-this-role-help-me-grow-as-a-professional">How did this role help me grow as a professional?</h2>
      <p class="lead" id="lessons-learned"><i lang="es">“Entregar trabajando.”</i> Show that it works.</p>
      <p>My supervisor taught me that if I claimed someone could process a certain amount of cloth in a shift, I should be able to show it over a full shift and explain any delays beyond that person’s control.</p>
      <p>I had to check my own work, too. I’d averaged machine speeds using the number of fabric references. A rarely made fabric could end up counting as much as one we ran all the time. I went back and weighted the calculation by the metres actually processed.</p>
      <p>Getting to know the operators made it easier to try a change together and come back to see how it was working. Some of the quickest fixes came from putting the numbers beside what people could show me on the floor.</p>
      <p class="ref">Report pp. 23, 28, 41–42</p>
      <h3 class="recollections">What I remember about the internship</h3>
      <dl class="notes">
        <div><dt id="team">Team</dt><dd>I worked closely with one supervisor and two main coworkers, and with people across the factory floor. I gained more independence as I went, and more confidence working through unfamiliar industrial processes with other people.</dd></div>
        <div><dt id="challenges">Challenges</dt><dd>One project took considerable physical stamina. I also had to learn how to defend an analysis in a room full of people looking for the part I might have missed.</dd></div>
        <div><dt id="impact-on-company">Impact</dt><dd>I remember changes to staffing assignments and less rework at the entrance. I credited the work with helping lower finishing costs in my account of the job. The report documents the joining changes and staffing proposals, with no final staffing record or verified cost or waste figures.</dd></div>
        <div><dt id="feedbackrecognition">Recognition</dt><dd>I was asked twice to stay on full-time after the internship.</dd></div>
      </dl>
      <aside class="source">
        <h3>About this notebook</h3>
        <p>I’ve reconstructed these notes from my 2014 engineering practice report and my later account of working at Coltejer. Page references use the report’s printed numbering, which matches the PDF. The drawings are schematics, drawn here to explain the process.</p>
      </aside>
    </div>
  </section>
</article>

<aside class="continue">
  <p class="kicker">Follow a question <span class="slash">/</span> Resident Inventor</p>
  <a href="{{ '/navigation/questions/' | relative_url }}#connection-work">What work is hiding in a result that looks routine? <span aria-hidden="true">→</span></a>
</aside>
