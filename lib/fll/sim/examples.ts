/** Starting programs for the FLL practice simulator. Reviewed against the SPIKE App 3 Python API names; not tested on a real hub. */
export type FllExample = { id: string; code: string; mission: number; status: "reviewed" };

export const FLL_EXAMPLES: FllExample[] = [
  {
    id: "drive-back", mission: 1, status: "reviewed",
    code: `from hub import port
import motor_pair, runloop

async def main():
    motor_pair.pair(motor_pair.PAIR_1, port.A, port.B)
    await motor_pair.move_for_degrees(motor_pair.PAIR_1, 1250, 0, velocity=400)
    await runloop.sleep_ms(300)
    await motor_pair.move_for_degrees(motor_pair.PAIR_1, -1250, 0, velocity=400)
    print("back home")

runloop.run(main())
`,
  },
  {
    id: "gyro-turn", mission: 3, status: "reviewed",
    code: `from hub import port, motion_sensor
import motor_pair, runloop

def yaw():
    # tilt_angles() gives (yaw, pitch, roll) in decidegrees
    return motion_sensor.tilt_angles()[0]

async def gyro_turn(degrees, speed=200):
    motion_sensor.reset_yaw(0)
    steering = -100 if degrees > 0 else 100
    motor_pair.move(motor_pair.PAIR_1, steering, velocity=speed)
    while abs(yaw()) < abs(degrees) * 10 - 10:
        await runloop.sleep_ms(5)
    motor_pair.stop(motor_pair.PAIR_1)
    print(f"turned to {yaw() / 10} degrees")

async def main():
    motor_pair.pair(motor_pair.PAIR_1, port.A, port.B)
    await gyro_turn(90)          # face the back wall
    await motor_pair.move_for_degrees(motor_pair.PAIR_1, 900, 0, velocity=400)
    await motor_pair.move_for_degrees(motor_pair.PAIR_1, -800, 0, velocity=400)

runloop.run(main())
`,
  },
  {
    id: "line-follow", mission: 9, status: "reviewed",
    code: `from hub import port, motion_sensor
import motor_pair, motor, color_sensor, color, runloop

PAIR = motor_pair.PAIR_1

async def gyro_turn(degrees):
    motion_sensor.reset_yaw(0)
    motor_pair.move(PAIR, -100 if degrees > 0 else 100, velocity=200)
    while abs(motion_sensor.tilt_angles()[0]) < abs(degrees) * 10 - 10:
        await runloop.sleep_ms(5)
    motor_pair.stop(PAIR)

async def main():
    motor_pair.pair(PAIR, port.A, port.B)
    # Out of the launch area, then turn towards the back wall
    await motor_pair.move_for_degrees(PAIR, 700, 0, velocity=400)
    await gyro_turn(90)
    # Drive until the colour sensor sees the black line
    motor_pair.move(PAIR, 0, velocity=250)
    await runloop.until(lambda: color_sensor.color(port.E) == color.BLACK)
    motor_pair.stop(PAIR)
    print("line found")
    await motor_pair.move_for_degrees(PAIR, 150, 0, velocity=200)
    await gyro_turn(-90)
    # Follow the line's edge: dark steers left, white steers right
    motor.reset_relative_position(port.A, 0)
    while motor.relative_position(port.A) < 260:
        error = color_sensor.reflection(port.E) - 50
        motor_pair.move(PAIR, int(error * 0.8), velocity=200)
        await runloop.sleep_ms(10)
    motor_pair.stop(PAIR)
    await gyro_turn(90)
    # Raise the Research Platform with the attachment on port C
    await motor.run_for_degrees(port.C, 120, 300)
    print("platform raised")

runloop.run(main())
`,
  },
];
