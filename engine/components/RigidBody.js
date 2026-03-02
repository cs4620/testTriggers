class RigidBody extends Component{
  velocity = new Vector2(0,0)
  gravity = new Vector2(0,0)
  acceleration = new Vector2(0,0)
  update(){
    const totalAcceleration = this.acceleration.add(this.gravity)
    this.acceleration = new Vector2(0,0)
    this.velocity = this.velocity.add(totalAcceleration.times(Time.deltaTime))
    this.transform.position = this.transform.position.add(this.velocity.times(Time.deltaTime))
  }
}