/**
 * Starting projects for the FLL practice simulator. Reviewed against the SPIKE App 3 Python API names; not tested on a real hub.
 * Each project is main.py plus drive.py, a small helper library like the ones teams write, so learners see code split into files.
 * The helpers wait on the motors and the gyro, never on fixed sleeps, so a run does not depend on battery level or timing.
 */
import type { PyFile } from "./run.ts";

export type FllExample = { id: string; files: PyFile[]; mission: number; status: "reviewed" };

const DRIVE = `# drive.py: the team's driving helpers. main.py imports them.
from hub import port, motion_sensor
import motor_pair, runloop

PAIR = motor_pair.PAIR_1
WHEEL_CM = 17.6  # one turn of a 56 mm wheel moves 17.6 cm

def setup():
    motor_pair.pair(PAIR, port.A, port.B)
    motion_sensor.reset_yaw(0)

def yaw():
    # tilt_angles() gives (yaw, pitch, roll) in tenths of a degree
    return motion_sensor.tilt_angles()[0] / 10

async def drive_cm(cm, speed=400):
    # Waits until the wheels have turned far enough. Negative cm drives backwards.
    degrees = int(cm / WHEEL_CM * 360)
    await motor_pair.move_for_degrees(PAIR, degrees, 0, velocity=speed)

async def turn(degrees, speed=200):
    # Spins on the spot until the gyro reads the angle. Negative degrees turns the other way.
    motion_sensor.reset_yaw(0)
    motor_pair.move(PAIR, -100 if degrees > 0 else 100, velocity=speed)
    await runloop.until(lambda: abs(yaw()) >= abs(degrees) - 1)
    motor_pair.stop(PAIR)
`;

export const FLL_EXAMPLES: FllExample[] = [
  {
    id: "drive-back", mission: 1, status: "reviewed",
    files: [{ name: "main", code: `# main.py runs first. The helpers live in drive.py (the tab next to this one).
import runloop
from drive import setup, drive_cm

async def main():
    setup()
    await drive_cm(61)    # out to the Drone Survey
    await drive_cm(-61)   # and straight back home
    print("back home")

runloop.run(main())
` }, { name: "drive", code: DRIVE }],
  },
  {
    id: "gyro-turn", mission: 3, status: "reviewed",
    files: [{ name: "main", code: `import runloop
from drive import setup, drive_cm, turn, yaw

async def main():
    setup()
    await turn(90)        # face the back wall, checked with the gyro
    print("turned to", yaw(), "degrees")
    await drive_cm(44)    # push Flip the Rock
    await drive_cm(-39)   # back away

runloop.run(main())
` }, { name: "drive", code: DRIVE }],
  },
  {
    id: "line-follow", mission: 9, status: "reviewed",
    files: [{ name: "main", code: `from hub import port
import motor, motor_pair, color_sensor, color, runloop
from drive import PAIR, setup, drive_cm, turn

async def main():
    setup()
    # Out of the launch area, then turn towards the back wall
    await drive_cm(34)
    await turn(90)
    # Drive until the colour sensor sees the black line
    motor_pair.move(PAIR, 0, velocity=250)
    await runloop.until(lambda: color_sensor.color(port.E) == color.BLACK)
    motor_pair.stop(PAIR)
    print("line found")
    await drive_cm(7)
    await turn(-90)
    # Follow the line's edge for 260 wheel degrees: dark steers one way, white the other
    motor.reset_relative_position(port.A, 0)
    while motor.relative_position(port.A) < 260:
        error = color_sensor.reflection(port.E) - 50
        motor_pair.move(PAIR, int(error * 0.8), velocity=200)
    motor_pair.stop(PAIR)
    await turn(90)
    # Raise the Research Platform with the attachment on port C
    await motor.run_for_degrees(port.C, 120, 300)
    print("platform raised")

runloop.run(main())
` }, { name: "drive", code: DRIVE }],
  },
];
