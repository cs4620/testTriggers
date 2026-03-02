// Please carefully review the rules about academic integrity found in the academicIntegrity.md file found at the root of this project.

/**
 * Base class for all scenes
 * 
 * See https://docs.unity3d.com/ScriptReference/SceneManagement.Scene.html
 */
class Scene {
    gameObjects = []

    lastFrameMouseCollisions = []
    previousMouseDowns = []

    lastFrameGameObjectGameObjectCollisions = []

    instantiate(gameObject, position) {
        this.gameObjects.push(gameObject)
        gameObject.components[0].position = position
        return gameObject
    }

    update() {

        let thisFrameMouseCollisions = []
        let collidables = this.gameObjects.filter(go => go.getComponent(Collider))
        if (Input.mousePosition) {
            for (const collidable of collidables) {
                if (Collisions.isCollisionPointGameObject(Input.mousePosition, collidable))
                    thisFrameMouseCollisions.push(collidable)
            }
        }
        for (const collidable of thisFrameMouseCollisions) {
            if (this.lastFrameMouseCollisions.includes(collidable))
                collidable.broadcastMessage("onMouseOver")
            else
                collidable.broadcastMessage("onMouseEnter")
        }
        for (const collidable of this.lastFrameMouseCollisions) {
            if (!thisFrameMouseCollisions.includes(collidable)) {
                collidable.broadcastMessage("onMouseExit")
                this.previousMouseDowns = this.previousMouseDowns.filter(go => go != collidable)
            }
        }

        if (Input.mouseButtonsDownThisFrame.includes(0)) {
            for (const collidable of thisFrameMouseCollisions) {
                collidable.broadcastMessage("onMouseDown")
                if (!this.previousMouseDowns.includes(collidable)) {
                    this.previousMouseDowns.push(collidable)
                }
            }
        }

        if (Input.mouseButtonsUpThisFrame.includes(0)) {
            for (const collidable of thisFrameMouseCollisions) {
                collidable.broadcastMessage("onMouseUp")
                if (this.previousMouseDowns.includes(collidable)) {
                    collidable.broadcastMessage("onMouseUpAsButton")
                }
            }
            this.previousMouseDowns = []
        }

        if (Input.mouseButtonsDown.includes(0) && Input.mousePositionDelta?.magnitude != 0) {
            const union = [...new Set([...thisFrameMouseCollisions, ...this.lastFrameMouseCollisions])]
            for (const collidable of union) {
                collidable.broadcastMessage("onMouseDrag")
                if (this.lastFrameMouseCollisions.includes(collidable)
                    && !thisFrameMouseCollisions.includes(collidable)) {
                    thisFrameMouseCollisions.push(collidable)
                }
            }
        }



        this.lastFrameMouseCollisions = thisFrameMouseCollisions


        //Now handle physics
        const thisFrameGameObjectGameObjectCollisions = []
        for (let i = 0; i < collidables.length; i++) {
            for (let j = i + 1; j < collidables.length; j++) {
                const a = collidables[i]
                const b = collidables[j]
                if(!a.getComponent(RigidBody) && !b.getComponent(RigidBody))
                    continue //Unity DOES NOT respond to collision if neither of the objects has a rigid body
                const result = Collisions.isCollisionGameObjectGameObject(a, b)
                if(!result)
                    continue //We don't handle collisions if there isn't a collision :)
                const isTrigger = a.getComponent(Collider).isTrigger || b.getComponent(Collider).isTrigger
                const collisionPair = a.id < b.id ? {one: a, two: b, isTrigger, result} : {one: b, two: a, isTrigger, result}
                thisFrameGameObjectGameObjectCollisions.push(collisionPair)
            }
        }

        for(const collisionPair of thisFrameGameObjectGameObjectCollisions){
            const type = collisionPair.isTrigger ? "onTrigger" : "onCollision"
            if(!this.lastFrameGameObjectGameObjectCollisions.some(p=>p.one == collisionPair.one && p.two==collisionPair.two)){
                collisionPair.one.broadcastMessage(type + "Enter", [collisionPair.two])
                collisionPair.two.broadcastMessage(type + "Enter", [collisionPair.one])
            }
            else{
                collisionPair.one.broadcastMessage(type + "Stay", [collisionPair.two])
                collisionPair.two.broadcastMessage(type + "Stay", [collisionPair.one])
            }
            if(!collisionPair.isTrigger){
                //Respond to collision
                collisionPair.one.transform.position = collisionPair.one.transform.position.add(collisionPair.result)
                collisionPair.two.transform.position = collisionPair.two.transform.position.add(collisionPair.result.times(-1))
            }
        }

        for(const collisionPair of this.lastFrameGameObjectGameObjectCollisions){
            const type = collisionPair.isTrigger ? "onTrigger" : "onCollision"
            if(!thisFrameGameObjectGameObjectCollisions.some(p=>p.one == collisionPair.one && p.two == collisionPair.two)){
                collisionPair.one.broadcastMessage(type + "Exit", [collisionPair.two])
                collisionPair.two.broadcastMessage(type + "Exit", [collisionPair.one])
            }
        }



        this.lastFrameGameObjectGameObjectCollisions = thisFrameGameObjectGameObjectCollisions



        for (const gameObject of this.gameObjects) {
            gameObject.update()
        }


        //Call destroy on game objects marked for destroy
        this.gameObjects.filter(go => go.markForDestroy).forEach(go => go.broadcastMessage("onDestroy"))
        //Destroy game objects
        this.gameObjects = this.gameObjects.filter(go => !go.markForDestroy)
    }

    draw(ctx) {
        for (const gameObject of this.gameObjects) {
            gameObject.draw(ctx)
        }
    }
}

function instantiate(gameObject, position) {
    return Engine.currentScene.instantiate(gameObject, position)
}